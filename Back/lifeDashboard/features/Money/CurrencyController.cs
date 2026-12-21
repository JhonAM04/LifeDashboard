using System.Security.Claims;
using lifeDashboard.data;
using lifeDashboard.features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Money;

// Monedas: los tipos de cambio de referencia y la moneda principal del usuario.
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CurrencyController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ExchangeRateService _rates;
    private readonly TokenService _tokens;

    public CurrencyController(AppDbContext context, ExchangeRateService rates, TokenService tokens)
    {
        _context = context;
        _rates = rates;
        _tokens = tokens;
    }

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Los clientes calculan con esto la vista previa de una conversión; el servidor vuelve a convertir al guardar
    [HttpGet("rates")]
    public async Task<IActionResult> GetRates(CancellationToken ct)
    {
        var snapshot = await _rates.GetSnapshotAsync(ct);
        return Ok(new RatesResponse(
            "USD",
            snapshot?.FetchedAt,
            snapshot?.Source,
            ExchangeRateService.AttributionName,
            ExchangeRateService.AttributionUrl,
            snapshot?.PerUsd ?? new Dictionary<string, decimal>()));
    }

    // Si ya hizo algo con su dinero (un gasto, un ingreso, una suscripción, un saldo) la moneda principal ya no se puede cambiar
    private async Task<bool> HasMoneyDataAsync(Guid userId, CancellationToken ct)
    {
        if (await _context.Expenses.AnyAsync(e => e.UserId == userId, ct)) return true;
        if (await _context.Incomes.AnyAsync(i => i.UserId == userId, ct)) return true;
        if (await _context.Subscriptions.AnyAsync(s => s.UserId == userId, ct)) return true;
        if (await _context.SavingsMovements.AnyAsync(m => m.UserId == userId, ct)) return true;
        return await _context.Wallets.AnyAsync(w => w.UserId == userId && (w.SpendableBalance != 0 || w.SavingsBalance != 0), ct);
    }

    [HttpGet("main")]
    public async Task<IActionResult> GetMain(CancellationToken ct)
    {
        var userId = GetUserId();
        var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        return Ok(new MainCurrencyResponse(user.Currency, user.Country, !await HasMoneyDataAsync(userId, ct)));
    }

    // Cambia la moneda principal. Responde con una sesión nueva: la moneda viaja dentro del token y el cliente la lee de ahí.
    [HttpPut("main")]
    public async Task<IActionResult> SetMain([FromBody] SetMainCurrencyRequest request, CancellationToken ct)
    {
        var currency = Currencies.Normalize(request.Currency);
        if (!Currencies.IsValid(currency))
            return BadRequest(new { message = "La moneda elegida no existe.", code = "invalid_currency" });

        var country = request.Country?.Trim();
        if (country is { Length: > 100 })
            return BadRequest(new { message = "El país no puede superar 100 caracteres." });

        var userId = GetUserId();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        if (currency != user.Currency && await HasMoneyDataAsync(userId, ct))
        {
            return Conflict(new
            {
                message = "Ya tienes movimientos registrados, así que la moneda principal no se puede cambiar. Si necesitas otra, crea una cuenta nueva.",
                code = "has_data"
            });
        }

        user.Currency = currency;
        if (!string.IsNullOrEmpty(country)) user.Country = country;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(ct);

        return Ok(await _tokens.IssueAsync(user));
    }
}
