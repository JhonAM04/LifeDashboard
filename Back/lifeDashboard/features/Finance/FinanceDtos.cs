namespace lifeDashboard.features.Finance;

// Estado de la Billetera
public record WalletResponse(
    decimal SpendableBalance,
    decimal SavingsBalance,
    decimal TotalBalance
);

// Mover fondos entre Ahorro y Gastos manualmente
public record TransferSavingsRequest(decimal Amount, bool MoveToSpendable);

// Ajuste manual del saldo de ahorro (ej. dinero que el usuario ya tenía guardado)
public record SetSavingsRequest(decimal SavingsBalance);

// Categorías
public record CreateCategoryRequest(string Name);
public record CategoryResponse(Guid Id, string Name, bool IsDefault);

// Ingresos
public record CreateIncomeRequest(
    string Description,
    decimal TotalAmount,
    decimal SavingsPercentage,
    DateTime IncomeDate,
    bool IsReceived,
    // Banco al que llega, opcional
    Guid? BankId = null,
    // Moneda en la que se escribió TotalAmount (código ISO 4217); sin ella es la moneda principal del usuario. ExchangeRate es el
    // tipo de cambio a la moneda principal que el usuario escribió a mano (unidades de la principal por 1 de la otra); sin él se usa el de hoy.
    string? Currency = null,
    decimal? ExchangeRate = null
);

// Confirmar un ingreso programado cuando llega su fecha: define cuánto va a ahorro. Si el ingreso es en otra moneda se
// convierte ahora, con el tipo de cambio de hoy o con el que escriba el usuario (ExchangeRate).
public record ReceiveIncomeRequest(decimal SavingsPercentage, decimal? ExchangeRate = null);

public record IncomeResponse(
    Guid Id,
    string Description,
    decimal TotalAmount,
    decimal SavingsPercentage,
    decimal SavingsAmount,
    decimal SpendableAmount,
    DateTime IncomeDate,
    bool IsReceived,
    // true si viene de un estado de cuenta importado
    bool IsImported = false,
    Guid? BankId = null,
    string? BankName = null,
    // Ingreso en otra moneda: TotalAmount ya está en la moneda principal; aquí el monto original, su moneda y el tipo de cambio
    // usado (null si fue en la moneda principal)
    string? OriginalCurrency = null,
    decimal? OriginalAmount = null,
    decimal? ExchangeRate = null
);

// Gastos. GrossAmount se escribe en Currency (o en la moneda principal si no se manda); lo guardado y lo que se descuenta de la
// billetera es el monto ya convertido.
public record CreateExpenseRequest(
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    Guid CategoryId,
    DateTime ExpenseDate,
    // Banco con el que se gasta, opcional
    Guid? BankId = null,
    // Tarjeta de crédito con la que se gasta (compra sin cuotas), opcional. No se puede dar junto con BankId.
    Guid? CreditCardId = null,
    // Moneda de GrossAmount (código ISO 4217) y tipo de cambio escrito a mano; los dos son opcionales (ver CreateIncomeRequest)
    string? Currency = null,
    decimal? ExchangeRate = null
);

public record UpdateExpenseRequest(
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    Guid CategoryId,
    DateTime ExpenseDate,
    Guid? BankId = null,
    Guid? CreditCardId = null,
    string? Currency = null,
    decimal? ExchangeRate = null
);

public record ExpenseResponse(
    Guid Id,
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    decimal IgvAmount,
    DateTime ExpenseDate,
    Guid CategoryId,
    string CategoryName,
    // Presente si el gasto lo generó una suscripción
    Guid? SubscriptionId = null,
    // true si viene de un estado de cuenta importado (no mueve el saldo)
    bool IsImported = false,
    // Compra en otra moneda: GrossAmount ya está en la moneda principal; aquí el monto original, su moneda y el tipo de cambio
    // (el que aplicó el banco, o el que se usó al registrarla). null si fue en la moneda principal.
    string? OriginalCurrency = null,
    decimal? OriginalAmount = null,
    decimal? ExchangeRate = null,
    Guid? BankId = null,
    string? BankName = null,
    Guid? CreditCardId = null,
    string? CreditCardName = null
);

// Suscripciones (gastos que se repiten cada mes)

// FirstDueDate: fecha del primer cobro (hoy o futura); su día del mes es el día de todos los cobros
public record CreateSubscriptionRequest(
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    Guid CategoryId,
    DateTime FirstDueDate,
    bool AutoCharge,
    // Solo en compras a cuotas: cuántas cuotas son, el precio al contado (opcional, para calcular el interés)
    // y cuántas ya se pagaron antes de registrarla. FirstDueDate es la próxima cuota por pagar.
    int? TotalInstallments = null,
    decimal? Principal = null,
    int PaidInstallments = 0,
    // Banco con el que se paga, opcional
    Guid? BankId = null,
    // Tarjeta de crédito con la que se paga, opcional. No se puede dar junto con BankId.
    Guid? CreditCardId = null,
    // Moneda de la suscripción o de la compra a cuotas (GrossAmount y Principal se escriben en ella); sin ella, la moneda principal
    string? Currency = null
);

// NextDueDate: próxima fecha de cobro (su día del mes pasa a ser el día de los cobros siguientes)
public record UpdateSubscriptionRequest(
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    Guid CategoryId,
    DateTime NextDueDate,
    bool AutoCharge,
    Guid? BankId = null,
    Guid? CreditCardId = null
);

public record SetSubscriptionActiveRequest(bool IsActive);

// DueDate identifica el cobro que se omite: así un doble toque no omite el del mes siguiente
public record SkipSubscriptionRequest(DateTime DueDate);

// Confirmar a mano un cobro. DueDate es el cobro que se paga; PaidDate, cuándo se pagó de verdad
// (hoy si falta; puede ser antes o después del vencimiento, pero no en el futuro).
public record ConfirmSubscriptionRequest(DateTime DueDate, DateTime? PaidDate);

// Status: scheduled (próximo cobro en el futuro) | due (manual, por confirmar) |
//         insufficient (automática, vencida pero sin saldo para cobrarla) | paused | completed (compra a cuotas terminada de pagar)
public record SubscriptionResponse(
    Guid Id,
    string Description,
    decimal GrossAmount,
    bool CalculateIgv,
    decimal IgvAmount,
    int DayOfMonth,
    bool AutoCharge,
    bool IsActive,
    DateTime NextDueDate,
    int PendingCount,
    string Status,
    Guid CategoryId,
    string CategoryName,
    // Solo en compras a cuotas (TotalInstallments != null). GrossAmount es el valor de cada cuota.
    int? TotalInstallments = null,
    int InstallmentsDone = 0,
    decimal? Principal = null,
    decimal RemainingDebt = 0,
    decimal? TotalInterest = null,
    decimal? RemainingInterest = null,
    decimal? AnnualRatePercent = null,
    Guid? BankId = null,
    string? BankName = null,
    // Moneda de la suscripción (siempre viene: la principal si no tiene otra). GrossAmount, IgvAmount, Principal y la deuda están
    // en esta moneda. MainAmount es lo que vale cada cobro hoy en la moneda principal (igual a GrossAmount si es la misma) y
    // CurrentRate el tipo de cambio de hoy que lo produce (null si es la misma moneda o si hoy no hay tipo de cambio).
    string Currency = "PEN",
    decimal? MainAmount = null,
    decimal? CurrentRate = null,
    Guid? CreditCardId = null,
    string? CreditCardName = null
);

// Bancos del usuario (los crea él mismo, como las categorías)
public record CreateBankRequest(string Name);
public record BankResponse(Guid Id, string Name);

// Tarjetas de crédito del usuario (las crea él mismo, como los bancos). ClosingDay y DueDay son el día del mes (1-31) en
// que cierra el período de facturación y en que vence el pago; en los meses más cortos caen en el último día.
public record CreateCreditCardRequest(
    string Name,
    decimal CreditLine,
    int ClosingDay,
    int DueDay,
    Guid? BankId = null,
    string? Currency = null
);

public record UpdateCreditCardRequest(
    string Name,
    decimal CreditLine,
    int ClosingDay,
    int DueDay,
    Guid? BankId = null
);

public record CreditCardResponse(
    Guid Id,
    string Name,
    decimal CreditLine,
    int ClosingDay,
    int DueDay,
    string Currency,
    // Deuda actual y lo que queda de línea de crédito (CreditLine - Balance)
    decimal Balance,
    decimal Available,
    Guid? BankId = null,
    string? BankName = null
);

// Pagar (total o parcialmente) la deuda de una tarjeta de crédito, desde el saldo disponible o el ahorro.
public record PayCreditCardRequest(decimal Amount, bool FromSavings = false);