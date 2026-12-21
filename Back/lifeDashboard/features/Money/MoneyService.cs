using lifeDashboard.data;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Money;

// Error de monedas con el código HTTP que debe devolver quien lo atrape. Code deja al cliente reaccionar
// ("rate_unavailable": que escriba el tipo de cambio él mismo).
public class MoneyException : Exception
{
    public int StatusCode { get; }
    public string Code { get; }

    public MoneyException(int statusCode, string message, string code) : base(message)
    {
        StatusCode = statusCode;
        Code = code;
    }
}

// Resultado de convertir un monto a la moneda principal. Currency, OriginalAmount y Rate son null cuando el monto ya estaba en
// la moneda principal (no hubo conversión): así se guardan en el gasto o ingreso, y null significa "en la moneda principal".
public record Conversion(decimal MainAmount, string? Currency, decimal? OriginalAmount, decimal? Rate);

// Conversión de montos a la moneda principal del usuario. Todo el dinero de la billetera, los gráficos y el calendario está en esa
// moneda; los montos que el usuario escribe en otra se convierten al guardarlos y guardan además el original y el tipo de cambio.
public class MoneyService
{
    // Tope de un monto, antes y después de convertir: solo evita desbordes por un error al escribir
    public const decimal MaxAmount = 1_000_000_000_000m;
    // Tipo de cambio aceptable (unidades de la moneda principal por 1 de la otra): de 1 rial iraní en dólares a 1 dólar en riales
    private const decimal MinRate = 0.0000001m;
    private const decimal MaxRate = 10_000_000m;

    private readonly AppDbContext _context;
    private readonly ExchangeRateService _rates;

    public MoneyService(AppDbContext context, ExchangeRateService rates)
    {
        _context = context;
        _rates = rates;
    }

    // La moneda principal del usuario (soles si no hay dato)
    public async Task<string> GetMainCurrencyAsync(Guid userId, CancellationToken ct = default) =>
        await _context.Users.Where(u => u.Id == userId).Select(u => u.Currency).FirstOrDefaultAsync(ct) ?? Currencies.Default;

    // Cuántas unidades de la moneda principal vale 1 de `currency` hoy (null si no hay tipo de cambio)
    public Task<decimal?> RateToMainAsync(string currency, string main, CancellationToken ct = default) =>
        _rates.GetRateAsync(currency, main, ct);

    // Convierte un monto escrito en `currency` (o en la principal, si es null o igual a ella) a la moneda principal.
    // rateOverride es el tipo de cambio que el usuario escribió a mano (el de su banco): si falta se usa el de hoy.
    public async Task<Conversion> ConvertAsync(string main, string? currency, decimal amount, decimal? rateOverride, CancellationToken ct = default)
    {
        if (amount <= 0 || amount > MaxAmount)
            throw new MoneyException(400, "El monto debe ser mayor a cero.", "invalid_amount");

        // Todo se redondea con los medios hacia arriba (10.005 -> 10.01), igual que la vista previa de la web y el móvil
        var code = Currencies.Normalize(currency);
        var original = Math.Round(amount, 2, MidpointRounding.AwayFromZero);
        if (code.Length == 0 || code == main)
        {
            if (original <= 0) throw new MoneyException(400, "El monto debe ser mayor a cero.", "invalid_amount");
            return new Conversion(original, null, null, null);
        }

        if (!Currencies.IsValid(code))
            throw new MoneyException(400, "La moneda elegida no existe.", "invalid_currency");

        decimal rate;
        if (rateOverride is decimal given)
        {
            if (given < MinRate || given > MaxRate)
                throw new MoneyException(400, "El tipo de cambio no es válido.", "invalid_rate");
            rate = given;
        }
        else
        {
            rate = await _rates.GetRateAsync(code, main, ct)
                ?? throw new MoneyException(400, $"No tenemos el tipo de cambio de {code} a {main} en este momento. Escríbelo tú en el formulario.", "rate_unavailable");
        }

        rate = Math.Round(rate, 8, MidpointRounding.AwayFromZero);
        var converted = Math.Round(original * rate, 2, MidpointRounding.AwayFromZero);
        if (original <= 0 || converted <= 0 || converted > MaxAmount)
            throw new MoneyException(400, "El monto, ya convertido, no es válido.", "invalid_amount");

        return new Conversion(converted, code, original, rate);
    }
}
