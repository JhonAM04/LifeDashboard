namespace lifeDashboard.features.Imports;

// Estado de cada movimiento al compararlo con lo que el usuario ya tiene:
//   new       no está registrado: se puede importar
//   imported  ya se importó antes (mismo estado de cuenta o uno que se solapa): se omite
//   possible  hay un gasto o ingreso registrado a mano ese día por ese mismo monto: probable duplicado, el usuario decide
public static class MovementStatus
{
    public const string New = "new";
    public const string Imported = "imported";
    public const string Possible = "possible";
}

public record PreviewMovement(
    DateOnly OperationDate,
    DateOnly ValueDate,
    string RawDescription,
    string Description,
    decimal Amount,
    bool IsDebit,
    decimal BalanceAfter,
    bool BalanceOk,
    string? OriginalCurrency,
    decimal? OriginalAmount,
    decimal? ExchangeRate,
    string Status
);

public record StatementPreviewResponse(
    string Bank,
    string AccountType,
    string AccountSuffix,
    DateOnly PeriodStart,
    DateOnly PeriodEnd,
    decimal OpeningBalance,
    decimal ClosingBalance,
    bool TotalsOk,
    List<string> Warnings,
    List<PreviewMovement> Movements
);

// Lo que el usuario decidió importar. CategoryId es obligatorio en los gastos (cargos) y no se usa en los ingresos (abonos).
public record ConfirmImportItem(
    DateOnly OperationDate,
    DateOnly ValueDate,
    string RawDescription,
    string Description,
    decimal Amount,
    bool IsDebit,
    decimal BalanceAfter,
    Guid? CategoryId,
    string? OriginalCurrency,
    decimal? OriginalAmount,
    decimal? ExchangeRate
);

// AdjustBalance: además deja el saldo disponible igual al saldo final del banco (opcional)
public record ConfirmImportRequest(
    string Bank,
    string AccountSuffix,
    decimal ClosingBalance,
    bool AdjustBalance,
    List<ConfirmImportItem> Items
);

public record ConfirmImportResponse(int ExpensesCreated, int IncomesCreated, int Skipped, decimal? SpendableBalance);
