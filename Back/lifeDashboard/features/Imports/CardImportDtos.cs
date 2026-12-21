namespace lifeDashboard.features.Imports;

public record PreviewCardMovement(
    DateOnly Date,
    string RawDescription,
    string Description,
    decimal Amount,
    bool IsCharge,
    // new: se puede importar. imported: ya se importó antes (mismo estado de cuenta u otro que se solapa), se omite.
    // Un pago realizado (IsCharge = false) siempre es "payment": es solo informativo, nunca se guarda.
    string Status
);

public record PreviewCardInstallmentMovement(
    DateOnly PurchaseDate,
    string RawDescription,
    string Description,
    decimal Price,
    int CurrentInstallment,
    int TotalInstallments,
    double? AnnualRatePercent,
    decimal PaymentAmount,
    string Status
);

public record CardStatementPreviewResponse(
    string Bank,
    string CardSuffix,
    DateOnly PeriodStart,
    DateOnly PeriodEnd,
    decimal CreditLine,
    decimal UsedLine,
    List<string> Warnings,
    List<PreviewCardMovement> Movements,
    List<PreviewCardInstallmentMovement> InstallmentMovements
);

// La tarjeta a la que se asocian los movimientos importados: una que ya existe, o los datos para crear una nueva (igual que al
// crearla a mano en Finanzas). Currency no se pide aquí: una tarjeta recién creada por un import queda en la moneda principal.
public record NewCreditCardForImport(string Name, decimal CreditLine, int ClosingDay, int DueDay, Guid? BankId);

public record ConfirmCardImportItem(DateOnly Date, string RawDescription, string Description, decimal Amount, Guid CategoryId);

public record ConfirmCardInstallmentItem(
    DateOnly PurchaseDate,
    string RawDescription,
    string Description,
    decimal Price,
    int CurrentInstallment,
    int TotalInstallments,
    double? AnnualRatePercent,
    decimal PaymentAmount,
    Guid CategoryId
);

// CreditCardId o NewCreditCard, uno de los dos. UsedLine es la línea utilizada que trae el estado de cuenta: al confirmar, la
// deuda de la tarjeta queda exactamente en ese monto (el dato real del banco, que ya descuenta los pagos realizados: por eso no
// hace falta registrarlos uno por uno).
public record ConfirmCardImportRequest(
    string Bank,
    string CardSuffix,
    // Fecha de cierre del estado de cuenta: con ella se registra la cuota de este período (no con la fecha en que se confirma el import)
    DateOnly PeriodEnd,
    decimal UsedLine,
    Guid? CreditCardId,
    NewCreditCardForImport? NewCreditCard,
    List<ConfirmCardImportItem> Items,
    List<ConfirmCardInstallmentItem> InstallmentItems
);

public record ConfirmCardImportResponse(Guid CreditCardId, string CreditCardName, int ExpensesCreated, int InstallmentsCreated, int Skipped, decimal Balance);
