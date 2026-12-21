namespace lifeDashboard.features.Money;

// Los tipos de cambio de referencia: cuántas unidades de cada moneda vale 1 dólar. El cambio entre dos monedas cualesquiera
// sale de dividir (Rates[a] / Rates[b]). UpdatedAt y Source son null (y Rates va vacío) si todavía no se pudo traer nada.
// AttributionName y AttributionUrl son el crédito que exige la API y que la app muestra junto a los tipos de cambio.
public record RatesResponse(
    string Base,
    DateTime? UpdatedAt,
    string? Source,
    string AttributionName,
    string AttributionUrl,
    IReadOnlyDictionary<string, decimal> Rates
);

// La moneda principal del usuario. CanChange es false cuando ya tiene movimientos: cambiarla dejaría todos sus montos
// pasados en una moneda que no es la suya.
public record MainCurrencyResponse(string Currency, string? Country, bool CanChange);

public record SetMainCurrencyRequest(string Currency, string? Country = null);
