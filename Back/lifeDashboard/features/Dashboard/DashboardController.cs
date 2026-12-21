using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using lifeDashboard.features.Finance;
using Microsoft.AspNetCore.Mvc;

namespace lifeDashboard.features.Dashboard;

// Datos agregados para los gráficos del Home. Todos son de solo lectura.
// Parámetros comunes (opcionales):
//   today  -> la fecha del usuario, "2026-10-22" (si falta, se usa la fecha UTC del servidor)
//   month, year -> mes a consultar (si faltan, el mes de "today")
[Authorize]
[ApiController]
[Route("api/[controller]")]
[ServiceFilter(typeof(SubscriptionCatchUpFilter))] // los cobros automáticos vencidos ya cuentan en los gráficos
public class DashboardController : ControllerBase
{
    private readonly DashboardService _service;

    public DashboardController(DashboardService service)
    {
        _service = service;
    }

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private IActionResult InvalidPeriod() => BadRequest(new { message = "El mes o el año no son válidos." });

    private IActionResult InvalidMonths() => BadRequest(new { message = "La cantidad de meses debe estar entre 1 y 24." });

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();

        return Ok(await _service.GetSummaryAsync(GetUserId(), period));
    }

    [HttpGet("spending-pace")]
    public async Task<IActionResult> GetSpendingPace([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();

        return Ok(await _service.GetSpendingPaceAsync(GetUserId(), period));
    }

    [HttpGet("expenses-by-category")]
    public async Task<IActionResult> GetExpensesByCategory([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();

        return Ok(await _service.GetExpensesByCategoryAsync(GetUserId(), period));
    }

    [HttpGet("income-vs-expenses")]
    public async Task<IActionResult> GetIncomeVsExpenses([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year, [FromQuery] int months = 6)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();
        if (months < 1 || months > 24) return InvalidMonths();

        return Ok(await _service.GetIncomeVsExpensesAsync(GetUserId(), period, months));
    }

    [HttpGet("savings-trend")]
    public async Task<IActionResult> GetSavingsTrend([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year, [FromQuery] int months = 12)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();
        if (months < 1 || months > 24) return InvalidMonths();

        return Ok(await _service.GetSavingsTrendAsync(GetUserId(), period, months));
    }

    [HttpGet("tasks-by-month")]
    public async Task<IActionResult> GetTasksByMonth([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year, [FromQuery] int months = 6)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();
        if (months < 1 || months > 24) return InvalidMonths();

        return Ok(await _service.GetTasksByMonthAsync(GetUserId(), period, months));
    }

    [HttpGet("by-bank")]
    public async Task<IActionResult> GetByBank([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year, [FromQuery] int months = 1)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();
        if (months < 1 || months > 24) return InvalidMonths();

        return Ok(await _service.GetBanksAsync(GetUserId(), period, months));
    }

    [HttpGet("installments")]
    public async Task<IActionResult> GetInstallments([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();

        return Ok(await _service.GetInstallmentsAsync(GetUserId(), period));
    }

    [HttpGet("tasks-status")]
    public async Task<IActionResult> GetTasksStatus([FromQuery] DateOnly? today, [FromQuery] int? month, [FromQuery] int? year)
    {
        var period = DashboardService.ResolvePeriod(today, month, year);
        if (period == null) return InvalidPeriod();

        return Ok(await _service.GetTaskStatusAsync(GetUserId(), period));
    }
}
