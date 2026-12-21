using System.Security.Cryptography;
using System.Text;
using lifeDashboard.data;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Money;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Imports;

// Importar el estado de cuenta de una tarjeta de crédito: leerlo (vista previa) y guardar lo que el usuario confirme, siempre
// asociado a una tarjeta de crédito (una que ya tiene, o una nueva que crea en el momento).
//
// Cada compra (sin cuotas o una comisión/seguro) se guarda como un gasto normal de la tarjeta; cada compra a cuotas crea el plan
// de cuotas que sigue cobrando los meses siguientes, con esta primera cuota ya registrada. Los pagos realizados del período solo
// se muestran: al confirmar, la deuda de la tarjeta queda exactamente en la línea utilizada que trae el estado de cuenta (el
// dato real del banco, que ya descuenta esos pagos), así que no hace falta registrarlos uno por uno.
public class CardStatementImportService
{
    private const int MaxItems = 500;
    private const long MaxFileBytes = 5 * 1024 * 1024;
    public const long MaxRequestBytes = 10 * 1024 * 1024;

    private readonly AppDbContext _context;
    private readonly MoneyService _money;

    public CardStatementImportService(AppDbContext context, MoneyService money)
    {
        _context = context;
        _money = money;
    }

    public static long MaxBytes => MaxFileBytes;

    private async Task EnsurePenAccountAsync(Guid userId, CancellationToken ct)
    {
        var main = await _money.GetMainCurrencyAsync(userId, ct);
        if (main != Currencies.Default)
            throw new StatementException("currency_not_supported",
                $"Por ahora los estados de cuenta solo se pueden importar si tu moneda principal es el sol (PEN). La tuya es {main}.", 400);
    }

    // Huella de un gasto importado de tarjeta: banco, tarjeta, fecha, descripción original y monto. A diferencia de una cuenta,
    // no hay saldo posterior que la haga única, pero el mismo movimiento de un mismo banco/tarjeta no se repite nunca.
    private static string KeyOf(string bank, string cardSuffix, DateOnly date, string rawDescription, decimal amount)
    {
        var text = string.Join("|", "card", bank, cardSuffix, date.ToString("yyyy-MM-dd"), rawDescription.Trim(), amount.ToString("0.00"));
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    }

    // Huella de una cuota: igual, pero por el número de cuota (así una compra a cuotas no se confunde mes a mes, aunque el
    // monto de la cuota sea el mismo)
    private static string InstallmentKeyOf(string bank, string cardSuffix, DateOnly purchaseDate, string rawDescription, int currentInstallment) =>
        KeyOf(bank, cardSuffix, purchaseDate, $"{rawDescription}#{currentInstallment}", 0m);

    private static DateTime AsUtcDay(DateOnly date) => new(date.Year, date.Month, date.Day, 0, 0, 0, DateTimeKind.Utc);

    // --- Vista previa ---

    public async Task<CardStatementPreviewResponse> PreviewAsync(Guid userId, Stream pdf, string? password, CancellationToken ct = default)
    {
        await EnsurePenAccountAsync(userId, ct);
        var lines = PdfTextReader.ReadPositionedLines(pdf, password);
        var statement = CardStatementParsers.Parse(lines);

        var simpleKeys = statement.Movements.Where(m => m.IsCharge)
            .Select(m => KeyOf(statement.Bank, statement.CardSuffix, m.Date, m.RawDescription, m.Amount)).ToList();
        var installmentKeys = statement.InstallmentMovements
            .Select(m => InstallmentKeyOf(statement.Bank, statement.CardSuffix, m.PurchaseDate, m.RawDescription, m.CurrentInstallment)).ToList();
        var allKeys = simpleKeys.Concat(installmentKeys).ToList();

        var knownKeys = new HashSet<string>(allKeys.Count == 0
            ? []
            : await _context.Expenses.Where(e => e.UserId == userId && e.ImportKey != null && allKeys.Contains(e.ImportKey)).Select(e => e.ImportKey!).ToListAsync(ct));

        var movements = statement.Movements.Select(m =>
        {
            var status = !m.IsCharge ? "payment"
                : knownKeys.Contains(KeyOf(statement.Bank, statement.CardSuffix, m.Date, m.RawDescription, m.Amount)) ? "imported"
                : "new";
            return new PreviewCardMovement(m.Date, m.RawDescription, m.Description, m.Amount, m.IsCharge, status);
        }).ToList();

        var installments = statement.InstallmentMovements.Select(m =>
        {
            var status = knownKeys.Contains(InstallmentKeyOf(statement.Bank, statement.CardSuffix, m.PurchaseDate, m.RawDescription, m.CurrentInstallment))
                ? "imported" : "new";
            return new PreviewCardInstallmentMovement(m.PurchaseDate, m.RawDescription, m.Description, m.Price, m.CurrentInstallment,
                m.TotalInstallments, m.AnnualRatePercent, m.PaymentAmount, status);
        }).ToList();

        return new CardStatementPreviewResponse(statement.Bank, statement.CardSuffix, statement.PeriodStart, statement.PeriodEnd,
            statement.CreditLine, statement.UsedLine, statement.Warnings, movements, installments);
    }

    // --- Confirmar ---

    public async Task<ConfirmCardImportResponse> ConfirmAsync(Guid userId, ConfirmCardImportRequest request, DateOnly today, CancellationToken ct = default)
    {
        await EnsurePenAccountAsync(userId, ct);
        if (!CardStatementParsers.Supported.Contains(request.Bank))
            throw new StatementException("unsupported_bank", "Ese banco todavía no está disponible para importar tarjetas.", 400);
        if (request.CardSuffix.Length != 4 || !request.CardSuffix.All(char.IsDigit))
            throw new StatementException("invalid_request", "Los datos de la tarjeta no son válidos.", 400);
        if (request.UsedLine < 0)
            throw new StatementException("invalid_request", "La línea utilizada no es válida.", 400);
        if (request.PeriodEnd < new DateOnly(2000, 1, 1) || request.PeriodEnd > today)
            throw new StatementException("invalid_request", "La fecha de cierre del estado de cuenta no es válida.", 400);
        if (request.Items.Count == 0 && request.InstallmentItems.Count == 0)
            throw new StatementException("invalid_request", "No hay movimientos para importar.", 400);
        if (request.Items.Count + request.InstallmentItems.Count > MaxItems)
            throw new StatementException("invalid_request", $"Se pueden importar hasta {MaxItems} movimientos a la vez.", 400);
        if ((request.CreditCardId == null) == (request.NewCreditCard == null))
            throw new StatementException("invalid_request", "Elige una tarjeta de crédito ya creada, o los datos para crear una nueva.", 400);

        var oldest = new DateOnly(2000, 1, 1);
        var newest = today.AddDays(1);
        foreach (var item in request.Items)
        {
            if (item.Amount <= 0 || item.Amount > 100_000_000m || Math.Round(item.Amount, 2) != item.Amount)
                throw new StatementException("invalid_request", "Hay un movimiento con un monto que no es válido.", 400);
            if (item.Date < oldest || item.Date > newest)
                throw new StatementException("invalid_request", "Hay un movimiento con una fecha que no es válida.", 400);
            if (string.IsNullOrWhiteSpace(item.RawDescription) || item.RawDescription.Length > 400 || string.IsNullOrWhiteSpace(item.Description))
                throw new StatementException("invalid_request", "Hay un movimiento sin descripción válida.", 400);
        }
        foreach (var item in request.InstallmentItems)
        {
            if (item.Price <= 0 || item.Price > 100_000_000m) throw new StatementException("invalid_request", "Hay una compra a cuotas con un precio que no es válido.", 400);
            if (item.PaymentAmount <= 0 || item.PaymentAmount > 100_000_000m) throw new StatementException("invalid_request", "Hay una compra a cuotas con un monto de cuota que no es válido.", 400);
            if (item.TotalInstallments < Installments.MinCount || item.TotalInstallments > Installments.MaxCount)
                throw new StatementException("invalid_request", $"El número de cuotas debe estar entre {Installments.MinCount} y {Installments.MaxCount}.", 400);
            if (item.CurrentInstallment < 1 || item.CurrentInstallment > item.TotalInstallments)
                throw new StatementException("invalid_request", "Hay una compra a cuotas con un número de cuota que no es válido.", 400);
            if (item.PurchaseDate < oldest || item.PurchaseDate > newest)
                throw new StatementException("invalid_request", "Hay una compra a cuotas con una fecha que no es válida.", 400);
            if (string.IsNullOrWhiteSpace(item.Description))
                throw new StatementException("invalid_request", "Hay una compra a cuotas sin descripción válida.", 400);
        }

        var categoryIds = request.Items.Select(i => i.CategoryId).Concat(request.InstallmentItems.Select(i => i.CategoryId)).Distinct().ToList();
        var validCategories = await _context.Categories
            .Where(c => categoryIds.Contains(c.Id) && (c.IsDefault || c.UserId == userId))
            .Select(c => c.Id).ToListAsync(ct);
        if (validCategories.Count != categoryIds.Count)
            throw new StatementException("invalid_request", "Una de las categorías elegidas no existe.", 400);

        await using var transaction = await _context.Database.BeginTransactionAsync(ct);
        try
        {
            await _context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({"subscriptions:" + userId}))", ct);

            var card = await ResolveCardAsync(userId, request, ct);

            var simpleKeyed = request.Items.Select(i => (Item: i, Key: KeyOf(request.Bank, request.CardSuffix, i.Date, i.RawDescription, i.Amount))).ToList();
            var installmentKeyed = request.InstallmentItems
                .Select(i => (Item: i, Key: InstallmentKeyOf(request.Bank, request.CardSuffix, i.PurchaseDate, i.RawDescription, i.CurrentInstallment))).ToList();
            var keys = simpleKeyed.Select(k => k.Key).Concat(installmentKeyed.Select(k => k.Key)).ToList();
            var known = new HashSet<string>(
                await _context.Expenses.Where(e => e.UserId == userId && e.ImportKey != null && keys.Contains(e.ImportKey)).Select(e => e.ImportKey!).ToListAsync(ct));

            int expenses = 0, installmentsCreated = 0, skipped = 0;

            foreach (var (item, key) in simpleKeyed)
            {
                if (!known.Add(key)) { skipped++; continue; }

                var description = item.Description.Trim();
                if (description.Length > 120) description = description[..120];

                _context.Expenses.Add(new Expense
                {
                    Description = description,
                    GrossAmount = item.Amount,
                    CalculateIgv = false,
                    IgvAmount = 0m,
                    ExpenseDate = AsUtcDay(item.Date),
                    CategoryId = item.CategoryId,
                    UserId = userId,
                    CreditCardId = card.Id,
                    IsImported = true,
                    ImportKey = key,
                });
                expenses++;
            }

            foreach (var (item, key) in installmentKeyed)
            {
                if (!known.Add(key)) { skipped++; continue; }

                var description = item.Description.Trim();
                if (description.Length > 120) description = description[..120];

                var principal = Installments.ImpliedMonthlyRate(item.Price, item.PaymentAmount, item.TotalInstallments) != null
                    ? item.Price
                    : (decimal?)null;

                var chargeDate = AsUtcDay(request.PeriodEnd);
                var completed = item.CurrentInstallment >= item.TotalInstallments;
                var subscription = new Subscription
                {
                    Description = description,
                    GrossAmount = item.PaymentAmount,
                    CalculateIgv = false,
                    DayOfMonth = chargeDate.Day,
                    AutoCharge = false,
                    IsActive = !completed,
                    NextDueDate = completed ? chargeDate : SubscriptionSchedule.Next(chargeDate, chargeDate.Day),
                    TotalInstallments = item.TotalInstallments,
                    InstallmentsDone = item.CurrentInstallment,
                    Principal = principal,
                    CreditCardId = card.Id,
                    CategoryId = item.CategoryId,
                    UserId = userId,
                };
                _context.Subscriptions.Add(subscription);

                _context.Expenses.Add(new Expense
                {
                    Description = $"{description} (cuota {item.CurrentInstallment}/{item.TotalInstallments})",
                    GrossAmount = item.PaymentAmount,
                    CalculateIgv = false,
                    IgvAmount = 0m,
                    ExpenseDate = chargeDate,
                    CategoryId = item.CategoryId,
                    UserId = userId,
                    CreditCardId = card.Id,
                    SubscriptionId = subscription.Id,
                    SubscriptionDueDate = chargeDate,
                    IsImported = true,
                    ImportKey = key,
                });
                installmentsCreated++;
            }

            // La deuda de la tarjeta queda en la línea utilizada que trae el estado de cuenta: ya incluye los pagos realizados
            // del período, así que es más confiable que sumar los gastos uno por uno.
            card.Balance = Math.Round(request.UsedLine, 2);
            card.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return new ConfirmCardImportResponse(card.Id, card.Name, expenses, installmentsCreated, skipped, card.Balance);
        }
        catch
        {
            _context.ChangeTracker.Clear();
            throw;
        }
    }

    private async Task<CreditCard> ResolveCardAsync(Guid userId, ConfirmCardImportRequest request, CancellationToken ct)
    {
        if (request.CreditCardId is Guid id)
        {
            var card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId, ct)
                ?? throw new StatementException("invalid_request", "La tarjeta de crédito elegida no existe.", 400);
            return card;
        }

        var data = request.NewCreditCard!;
        var name = (data.Name ?? "").Trim();
        if (name.Length == 0) throw new StatementException("invalid_request", "Escribe el nombre de la tarjeta.", 400);
        if (name.Length > 60) throw new StatementException("invalid_request", "El nombre de la tarjeta no puede superar 60 caracteres.", 400);
        if (data.CreditLine <= 0 || data.CreditLine > 100_000_000m)
            throw new StatementException("invalid_request", "La línea de crédito debe ser mayor a cero.", 400);
        if (data.ClosingDay is < 1 or > 31) throw new StatementException("invalid_request", "El día de cierre debe estar entre 1 y 31.", 400);
        if (data.DueDay is < 1 or > 31) throw new StatementException("invalid_request", "El día de pago debe estar entre 1 y 31.", 400);

        if (data.BankId is Guid bankId && !await _context.Banks.AnyAsync(b => b.Id == bankId && b.UserId == userId, ct))
            throw new StatementException("invalid_request", "El banco elegido no existe.", 400);

        var lower = name.ToLower();
        if (await _context.CreditCards.AnyAsync(c => c.UserId == userId && c.Name.ToLower() == lower, ct))
            throw new StatementException("invalid_request", "Ya tienes una tarjeta con ese nombre.", 400);

        var newCard = new CreditCard
        {
            Name = name,
            CreditLine = Math.Round(data.CreditLine, 2),
            ClosingDay = data.ClosingDay,
            DueDay = data.DueDay,
            BankId = data.BankId,
            UserId = userId,
        };
        _context.CreditCards.Add(newCard);
        return newCard;
    }
}
