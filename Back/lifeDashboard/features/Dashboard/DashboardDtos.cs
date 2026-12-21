namespace lifeDashboard.features.Dashboard;

// Un indicador con su comparativa. Previous es el mismo tramo del mes anterior
// (si hoy es el día 22, se compara contra el día 22 del mes pasado).
// ChangePercent es null cuando Previous es 0 (no hay base contra la cual comparar).
public record MetricResponse(decimal Current, decimal Previous, decimal? ChangePercent);

public record DashboardSummaryResponse(
    int Year,
    int Month,
    int Day,
    MetricResponse Balance,
    MetricResponse Income,
    MetricResponse Expenses,
    MetricResponse TasksCompleted
);

// Gasto acumulado día a día. Current es null después del día de corte;
// Previous es null si el mes anterior no tiene ese día (ej. día 31).
public record SpendingPointResponse(int Day, decimal? Current, decimal? Previous);

public record SpendingPaceResponse(
    int Year,
    int Month,
    int Day,
    decimal CurrentTotal,
    decimal PreviousSamePeriodTotal,
    decimal PreviousMonthTotal,
    decimal? ChangePercent,
    List<SpendingPointResponse> Points
);

public record CategoryExpenseResponse(Guid CategoryId, string Name, decimal Amount, decimal Percentage);

public record ExpensesByCategoryResponse(
    int Year,
    int Month,
    decimal Total,
    decimal PreviousSamePeriodTotal,
    decimal PreviousMonthTotal,
    decimal? ChangePercent,
    List<CategoryExpenseResponse> Categories
);

// Ingresos recibidos vs gastos de un mes (el balance se obtiene restando)
public record MonthlyFinanceResponse(int Year, int Month, decimal Income, decimal Expenses);

// Saved: lo que cambió el ahorro en el mes. Total: saldo de ahorro al cierre del mes.
public record SavingsPointResponse(int Year, int Month, decimal Saved, decimal Total);

public record MonthlyTasksResponse(int Year, int Month, int Created, int Completed);

// Tareas creadas en el mes, según su estado de hoy
public record TaskStatusResponse(int Year, int Month, int Completed, int Pending, int Overdue);

// Lo que se gastó y lo que se recibió por banco en los últimos Months meses (el mes actual hasta hoy). BankId es null para los
// movimientos sin banco (efectivo o sin especificar) y CreditCardId es null para los que no son de una tarjeta de crédito;
// nunca los dos a la vez. Solo aparecen los bancos y tarjetas con movimientos.
public record BankAmountsResponse(Guid? BankId, Guid? CreditCardId, string Name, decimal Expenses, decimal Income);

public record BankBreakdownResponse(int Year, int Month, int Months, decimal ExpensesTotal, decimal IncomeTotal, List<BankAmountsResponse> Banks);

// Compras a cuotas que aún se están pagando. MonthTotal es lo que se paga este mes en cuotas (lo ya pagado más lo que falta
// por pagar, MonthPending). RemainingInterest es null si ninguna compra tiene precio al contado (no se conoce el interés).
public record InstallmentsSummaryResponse(
    int ActivePlans,
    decimal RemainingDebt,
    decimal MonthTotal,
    decimal MonthPending,
    decimal? RemainingInterest
);
