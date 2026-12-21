using lifeDashboard.data;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Money;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Dashboard;

// Consultas de solo lectura para los gráficos del Home.
// Las fechas de calendario (gastos, ingresos) se guardan como medianoche UTC, así que se agrupan por su fecha UTC.
// Los gastos e ingresos ya están guardados en la moneda principal del usuario (se convierten al registrarlos): se suman tal cual.
public class DashboardService
{
    private readonly AppDbContext _context;
    private readonly MoneyService _money;

    public DashboardService(AppDbContext context, MoneyService money)
    {
        _context = context;
        _money = money;
    }

    // Mes consultado y hasta qué día llega: el día de "hoy" si es el mes en curso, o el mes completo si ya pasó.
    public record Period(int Year, int Month, int CutoffDay, DateOnly Today)
    {
        public int DaysInMonth => DateTime.DaysInMonth(Year, Month);
        public DateTime Start => new(Year, Month, 1, 0, 0, 0, DateTimeKind.Utc);
        public DateTime EndExclusive => Start.AddMonths(1);
        public DateTime CutoffExclusive => Start.AddDays(CutoffDay);

        // El mismo tramo del mes anterior (el corte no puede pasar de los días que tuvo ese mes)
        public Period Previous
        {
            get
            {
                var start = Start.AddMonths(-1);
                return new Period(start.Year, start.Month, Math.Min(CutoffDay, DateTime.DaysInMonth(start.Year, start.Month)), Today);
            }
        }
    }

    // today: la fecha del usuario (su zona horaria). Si no llega, se usa la fecha UTC del servidor.
    public static Period? ResolvePeriod(DateOnly? today, int? month, int? year)
    {
        var todayDate = today ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var y = year ?? todayDate.Year;
        var m = month ?? todayDate.Month;
        if (m < 1 || m > 12 || y < 2000 || y > 2100) return null;

        var isCurrentMonth = y == todayDate.Year && m == todayDate.Month;
        var cutoff = isCurrentMonth ? todayDate.Day : DateTime.DaysInMonth(y, m);
        return new Period(y, m, cutoff, todayDate);
    }

    private static decimal? ChangePercent(decimal current, decimal previous) =>
        previous == 0 ? null : Math.Round((current - previous) / Math.Abs(previous) * 100m, 1);

    private static MetricResponse Metric(decimal current, decimal previous) =>
        new(current, previous, ChangePercent(current, previous));

    private Task<decimal> SumIncomeAsync(Guid userId, DateTime from, DateTime toExclusive) =>
        _context.Incomes
            .Where(i => i.UserId == userId && i.IsReceived && i.IncomeDate >= from && i.IncomeDate < toExclusive)
            .SumAsync(i => i.TotalAmount);

    private Task<decimal> SumExpensesAsync(Guid userId, DateTime from, DateTime toExclusive) =>
        _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= from && e.ExpenseDate < toExclusive)
            .SumAsync(e => e.GrossAmount);

    private Task<int> CountCompletedAsync(Guid userId, DateTime from, DateTime toExclusive) =>
        _context.Tasks.CountAsync(t => t.UserId == userId && t.IsCompleted && t.CompletedAt >= from && t.CompletedAt < toExclusive);

    // --- Indicadores del mes ---

    public async Task<DashboardSummaryResponse> GetSummaryAsync(Guid userId, Period period)
    {
        var previous = period.Previous;

        var income = await SumIncomeAsync(userId, period.Start, period.CutoffExclusive);
        var previousIncome = await SumIncomeAsync(userId, previous.Start, previous.CutoffExclusive);
        var expenses = await SumExpensesAsync(userId, period.Start, period.CutoffExclusive);
        var previousExpenses = await SumExpensesAsync(userId, previous.Start, previous.CutoffExclusive);
        var completed = await CountCompletedAsync(userId, period.Start, period.CutoffExclusive);
        var previousCompleted = await CountCompletedAsync(userId, previous.Start, previous.CutoffExclusive);

        return new DashboardSummaryResponse(
            period.Year,
            period.Month,
            period.CutoffDay,
            Metric(income - expenses, previousIncome - previousExpenses),
            Metric(income, previousIncome),
            Metric(expenses, previousExpenses),
            Metric(completed, previousCompleted)
        );
    }

    // --- Gasto acumulado del mes contra el mes anterior ---

    public async Task<SpendingPaceResponse> GetSpendingPaceAsync(Guid userId, Period period)
    {
        var previous = period.Previous;
        var previousDays = DateTime.DaysInMonth(previous.Year, previous.Month);

        var currentRows = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= period.Start && e.ExpenseDate < period.CutoffExclusive)
            .Select(e => new { e.ExpenseDate, e.GrossAmount })
            .ToListAsync();
        var previousRows = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= previous.Start && e.ExpenseDate < previous.Start.AddMonths(1))
            .Select(e => new { e.ExpenseDate, e.GrossAmount })
            .ToListAsync();

        var currentByDay = currentRows.GroupBy(r => r.ExpenseDate.Day).ToDictionary(g => g.Key, g => g.Sum(r => r.GrossAmount));
        var previousByDay = previousRows.GroupBy(r => r.ExpenseDate.Day).ToDictionary(g => g.Key, g => g.Sum(r => r.GrossAmount));

        var points = new List<SpendingPointResponse>();
        decimal currentRunning = 0, previousRunning = 0, previousSamePeriod = 0;
        for (var day = 1; day <= Math.Max(period.DaysInMonth, previousDays); day++)
        {
            currentRunning += currentByDay.GetValueOrDefault(day);
            previousRunning += previousByDay.GetValueOrDefault(day);
            if (day == previous.CutoffDay) previousSamePeriod = previousRunning;

            points.Add(new SpendingPointResponse(
                day,
                day <= period.CutoffDay ? currentRunning : null,
                day <= previousDays ? previousRunning : null
            ));
        }

        return new SpendingPaceResponse(
            period.Year,
            period.Month,
            period.CutoffDay,
            currentRunning,
            previousSamePeriod,
            previousRunning,
            ChangePercent(currentRunning, previousSamePeriod),
            points
        );
    }

    // --- Gastos por categoría ---

    public async Task<ExpensesByCategoryResponse> GetExpensesByCategoryAsync(Guid userId, Period period)
    {
        var previous = period.Previous;

        var rows = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= period.Start && e.ExpenseDate < period.CutoffExclusive)
            .GroupBy(e => new { e.CategoryId, e.Category.Name })
            .Select(g => new { g.Key.CategoryId, g.Key.Name, Amount = g.Sum(e => e.GrossAmount) })
            .ToListAsync();

        var total = rows.Sum(r => r.Amount);
        var previousSamePeriod = await SumExpensesAsync(userId, previous.Start, previous.CutoffExclusive);
        var previousMonth = await SumExpensesAsync(userId, previous.Start, previous.Start.AddMonths(1));

        var categories = rows
            .OrderByDescending(r => r.Amount)
            .Select(r => new CategoryExpenseResponse(
                r.CategoryId,
                r.Name,
                r.Amount,
                total == 0 ? 0 : Math.Round(r.Amount / total * 100m, 1)))
            .ToList();

        return new ExpensesByCategoryResponse(
            period.Year,
            period.Month,
            total,
            previousSamePeriod,
            previousMonth,
            ChangePercent(total, previousSamePeriod),
            categories
        );
    }

    // --- Series de los últimos N meses (del más antiguo al actual) ---

    private static List<(int Year, int Month)> LastMonths(Period period, int months) =>
        Enumerable.Range(0, months)
            .Select(i => period.Start.AddMonths(-(months - 1 - i)))
            .Select(d => (d.Year, d.Month))
            .ToList();

    public async Task<List<MonthlyFinanceResponse>> GetIncomeVsExpensesAsync(Guid userId, Period period, int months)
    {
        var window = LastMonths(period, months);
        var from = new DateTime(window[0].Year, window[0].Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var incomes = await _context.Incomes
            .Where(i => i.UserId == userId && i.IsReceived && i.IncomeDate >= from && i.IncomeDate < period.CutoffExclusive)
            .Select(i => new { i.IncomeDate, i.TotalAmount })
            .ToListAsync();
        var expenses = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= from && e.ExpenseDate < period.CutoffExclusive)
            .Select(e => new { e.ExpenseDate, e.GrossAmount })
            .ToListAsync();

        return window
            .Select(w => new MonthlyFinanceResponse(
                w.Year,
                w.Month,
                incomes.Where(i => i.IncomeDate.Year == w.Year && i.IncomeDate.Month == w.Month).Sum(i => i.TotalAmount),
                expenses.Where(e => e.ExpenseDate.Year == w.Year && e.ExpenseDate.Month == w.Month).Sum(e => e.GrossAmount)))
            .ToList();
    }

    public async Task<List<SavingsPointResponse>> GetSavingsTrendAsync(Guid userId, Period period, int months)
    {
        var movements = await _context.SavingsMovements
            .Where(m => m.UserId == userId)
            .OrderBy(m => m.CreatedAt)
            .Select(m => new { m.CreatedAt, m.Amount, m.BalanceAfter })
            .ToListAsync();
        var currentSavings = await _context.Wallets
            .Where(w => w.UserId == userId)
            .Select(w => (decimal?)w.SavingsBalance)
            .FirstOrDefaultAsync() ?? 0m;

        // Antes del primer movimiento registrado, el saldo era el que había justo antes de ese movimiento
        var opening = movements.Count > 0 ? movements[0].BalanceAfter - movements[0].Amount : currentSavings;

        decimal BalanceBefore(DateTime exclusiveEnd) =>
            movements.LastOrDefault(m => m.CreatedAt < exclusiveEnd)?.BalanceAfter ?? opening;

        var window = LastMonths(period, months);
        var windowStart = new DateTime(window[0].Year, window[0].Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var previousTotal = BalanceBefore(windowStart);

        var points = new List<SavingsPointResponse>();
        foreach (var (year, month) in window)
        {
            var monthEnd = new DateTime(year, month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(1);
            var isCurrentMonth = year == period.Year && month == period.Month;
            var total = isCurrentMonth ? currentSavings : BalanceBefore(monthEnd);

            points.Add(new SavingsPointResponse(year, month, total - previousTotal, total));
            previousTotal = total;
        }
        return points;
    }

    public async Task<List<MonthlyTasksResponse>> GetTasksByMonthAsync(Guid userId, Period period, int months)
    {
        var window = LastMonths(period, months);
        var from = new DateTime(window[0].Year, window[0].Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var created = await _context.Tasks
            .Where(t => t.UserId == userId && t.CreatedAt >= from && t.CreatedAt < period.CutoffExclusive)
            .Select(t => t.CreatedAt)
            .ToListAsync();
        var completed = await _context.Tasks
            .Where(t => t.UserId == userId && t.IsCompleted && t.CompletedAt >= from && t.CompletedAt < period.CutoffExclusive)
            .Select(t => t.CompletedAt!.Value)
            .ToListAsync();

        return window
            .Select(w => new MonthlyTasksResponse(
                w.Year,
                w.Month,
                created.Count(d => d.Year == w.Year && d.Month == w.Month),
                completed.Count(d => d.Year == w.Year && d.Month == w.Month)))
            .ToList();
    }

    // --- Estado de las tareas creadas en el mes ---

    public async Task<TaskStatusResponse> GetTaskStatusAsync(Guid userId, Period period)
    {
        var tasks = await _context.Tasks
            .Where(t => t.UserId == userId && t.CreatedAt >= period.Start && t.CreatedAt < period.EndExclusive)
            .Select(t => new { t.IsCompleted, t.DueDate })
            .ToListAsync();

        var completed = tasks.Count(t => t.IsCompleted);
        var overdue = tasks.Count(t => !t.IsCompleted && t.DueDate != null && DateOnly.FromDateTime(t.DueDate.Value) < period.Today);
        var pending = tasks.Count - completed - overdue;

        return new TaskStatusResponse(period.Year, period.Month, completed, pending, overdue);
    }

    // --- Compras a cuotas ---

    public async Task<InstallmentsSummaryResponse> GetInstallmentsAsync(Guid userId, Period period)
    {
        var plans = await _context.Subscriptions
            .Where(s => s.UserId == userId && s.TotalInstallments != null)
            .ToListAsync();
        var active = plans.Where(s => s.IsActive && s.InstallmentsDone < s.TotalInstallments!.Value).ToList();

        // Lo ya pagado este mes incluye también planes que terminaron en este mes
        var planIds = plans.Select(s => s.Id).ToList();
        var paidThisMonth = planIds.Count == 0
            ? 0m
            : await _context.Expenses
                .Where(e => e.UserId == userId && e.SubscriptionId != null && planIds.Contains(e.SubscriptionId.Value)
                            && e.ExpenseDate >= period.Start && e.ExpenseDate < period.EndExclusive)
                .SumAsync(e => e.GrossAmount);

        // Un plan en otra moneda tiene su deuda, su cuota y su interés en esa moneda: se pasan a la principal con el tipo de cambio de hoy.
        // Si hoy no hay tipo de cambio para esa moneda, el plan no se suma (no se mezclan monedas).
        var main = await _money.GetMainCurrencyAsync(userId);
        var toMain = new Dictionary<string, decimal?>();
        foreach (var currency in active.Select(p => p.Currency).Where(c => c != null && c != main).Distinct())
            toMain[currency!] = await _money.RateToMainAsync(currency!, main);

        decimal debt = 0, pending = 0;
        decimal? interest = null;
        foreach (var plan in active)
        {
            var factor = plan.Currency == null || plan.Currency == main ? 1m : toMain.GetValueOrDefault(plan.Currency);
            if (factor is not decimal rate) continue;

            var total = plan.TotalInstallments!.Value;
            var summary = Installments.Summarize(plan.GrossAmount, total, plan.InstallmentsDone, plan.Principal);
            debt += Math.Round(summary.RemainingDebt * rate, 2);
            if (summary.RemainingInterest is decimal remainingInterest) interest = (interest ?? 0m) + Math.Round(remainingInterest * rate, 2);

            // Cuotas que caen hasta fin de mes (las atrasadas también cuentan como por pagar), sin pasar de las que faltan
            var due = plan.NextDueDate;
            var count = 0;
            while (due < period.EndExclusive && count < total - plan.InstallmentsDone)
            {
                count++;
                due = SubscriptionSchedule.Next(due, plan.DayOfMonth);
            }
            pending += Math.Round(count * plan.GrossAmount * rate, 2);
        }

        return new InstallmentsSummaryResponse(active.Count, debt, paidThisMonth + pending, pending, interest);
    }

    // --- Gastos e ingresos por banco y por tarjeta de crédito ---

    public async Task<BankBreakdownResponse> GetBanksAsync(Guid userId, Period period, int months)
    {
        var from = period.Start.AddMonths(-(months - 1));
        var to = period.CutoffExclusive;

        // Un gasto con tarjeta de crédito no cuenta aquí como "banco" (ni como "sin banco"): se agrupa aparte, más abajo
        var spent = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= from && e.ExpenseDate < to && e.CreditCardId == null)
            .GroupBy(e => e.BankId)
            .Select(g => new { BankId = g.Key, Total = g.Sum(e => e.GrossAmount) })
            .ToListAsync();
        var received = await _context.Incomes
            .Where(i => i.UserId == userId && i.IsReceived && i.IncomeDate >= from && i.IncomeDate < to)
            .GroupBy(i => i.BankId)
            .Select(g => new { BankId = g.Key, Total = g.Sum(i => i.TotalAmount) })
            .ToListAsync();
        // Las tarjetas de crédito no reciben ingresos: solo se suma lo gastado con cada una
        var spentByCard = await _context.Expenses
            .Where(e => e.UserId == userId && e.ExpenseDate >= from && e.ExpenseDate < to && e.CreditCardId != null)
            .GroupBy(e => e.CreditCardId)
            .Select(g => new { CreditCardId = g.Key!.Value, Total = g.Sum(e => e.GrossAmount) })
            .ToListAsync();

        var names = await _context.Banks.Where(b => b.UserId == userId).ToDictionaryAsync(b => b.Id, b => b.Name);
        var cardNames = await _context.CreditCards.Where(c => c.UserId == userId).ToDictionaryAsync(c => c.Id, c => c.Name);

        var banks = spent.Select(s => s.BankId).Union(received.Select(r => r.BankId))
            .Select(bankId => new BankAmountsResponse(
                bankId,
                null,
                bankId != null && names.TryGetValue(bankId.Value, out var name) ? name : "Sin banco",
                spent.FirstOrDefault(s => s.BankId == bankId)?.Total ?? 0m,
                received.FirstOrDefault(r => r.BankId == bankId)?.Total ?? 0m));

        var cards = spentByCard.Select(s => new BankAmountsResponse(
            null,
            s.CreditCardId,
            cardNames.TryGetValue(s.CreditCardId, out var cardName) ? cardName : "Tarjeta eliminada",
            s.Total,
            0m));

        var rows = banks.Concat(cards).OrderByDescending(b => b.Expenses + b.Income).ToList();

        return new BankBreakdownResponse(period.Year, period.Month, months, rows.Sum(b => b.Expenses), rows.Sum(b => b.Income), rows);
    }
}
