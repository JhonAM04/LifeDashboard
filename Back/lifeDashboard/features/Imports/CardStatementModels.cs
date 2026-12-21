namespace lifeDashboard.features.Imports;

// Un cargo o un pago del estado de cuenta de una tarjeta de crédito, tal como lo leyó el parser. Amount siempre es positivo.
// IsCharge: true en una compra o una comisión/seguro (aumenta la deuda, se puede importar); false en un pago realizado
// (reduce la deuda, pero solo se muestra: la deuda final se deja en UsedLine, el dato real del banco).
public record ParsedCardMovement(
    DateOnly Date,
    string RawDescription,
    string Description,
    decimal Amount,
    bool IsCharge
);

// Una compra a cuotas: el estado de cuenta solo trae la cuota de este período (las ya pagadas no se repiten). PurchaseDate es la
// fecha de la compra original; Price, el precio al contado; PaymentAmount, lo que vale esta cuota (capital + interés).
public record ParsedCardInstallmentMovement(
    DateOnly PurchaseDate,
    string RawDescription,
    string Description,
    decimal Price,
    int CurrentInstallment,
    int TotalInstallments,
    double? AnnualRatePercent,
    decimal PaymentAmount
);

public record ParsedCardStatement(
    string Bank,
    string CardSuffix,
    string Currency,
    DateOnly PeriodStart,
    DateOnly PeriodEnd,
    decimal CreditLine,
    decimal UsedLine,
    List<ParsedCardMovement> Movements,
    List<ParsedCardInstallmentMovement> InstallmentMovements,
    List<string> Warnings
);
