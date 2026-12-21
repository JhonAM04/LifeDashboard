using System.Security.Cryptography;
using System.Text;
using lifeDashboard.data;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Money;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Imports;

// Importar el estado de cuenta de un banco: leerlo (vista previa) y guardar lo que el usuario confirme.
//
// Lo importado es historial: crea ingresos y gastos con su fecha real, que alimentan los gráficos y el calendario, pero
// NO mueve el saldo de la billetera (el dinero ya se movió en el banco). Solo si el usuario lo pide, el saldo disponible
// pasa a ser el saldo final del banco. Cada movimiento lleva una huella (ImportKey): importar dos veces el mismo mes, o
// dos estados de cuenta que se solapan, no duplica nada.
public class StatementImportService
{
    private const int MaxItems = 1000;
    private const long MaxFileBytes = 5 * 1024 * 1024;
    // Tope de la petición completa: más grande que el archivo para que un PDF pasado de peso reciba el aviso claro (413) y no un error genérico
    public const long MaxRequestBytes = 10 * 1024 * 1024;

    private readonly AppDbContext _context;

    public StatementImportService(AppDbContext context) => _context = context;

    public static long MaxBytes => MaxFileBytes;

    // Los estados de cuenta que se leen son en soles y sus montos se guardan tal cual: solo valen para quien tiene el sol como moneda principal
    private async Task EnsurePenAccountAsync(Guid userId, CancellationToken ct)
    {
        var main = await _context.Users.Where(u => u.Id == userId).Select(u => u.Currency).FirstOrDefaultAsync(ct) ?? Currencies.Default;
        if (main != Currencies.Default)
            throw new StatementException("currency_not_supported",
                $"Por ahora los estados de cuenta solo se pueden importar si tu moneda principal es el sol (PEN). La tuya es {main}.", 400);
    }

    // Huella de un movimiento: banco, cuenta, fechas, descripción original, importe, signo y saldo posterior. El saldo la hace
    // única incluso entre dos pagos idénticos el mismo día, y es la misma en cualquier estado de cuenta donde aparezca (BCP no
    // imprime el saldo de cada fila: el parser lo calcula a partir del saldo anterior).
    public static string KeyOf(string bank, string accountSuffix, ConfirmImportItem item)
    {
        var text = string.Join("|",
            bank, accountSuffix, item.OperationDate.ToString("yyyy-MM-dd"), item.ValueDate.ToString("yyyy-MM-dd"),
            item.RawDescription.Trim(), item.Amount.ToString("0.00"), item.IsDebit ? "D" : "C", item.BalanceAfter.ToString("0.00"));
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text)));
    }

    private static DateTime AsUtcDay(DateOnly date) => new(date.Year, date.Month, date.Day, 0, 0, 0, DateTimeKind.Utc);

    // --- Vista previa ---

    public async Task<StatementPreviewResponse> PreviewAsync(Guid userId, Stream pdf, string? password, CancellationToken ct = default)
    {
        await EnsurePenAccountAsync(userId, ct);
        var lines = PdfTextReader.ReadPositionedLines(pdf, password);
        var statement = StatementParsers.Parse(lines);

        var keyed = statement.Movements
            .Select(m => (Movement: m, Key: KeyOf(statement.Bank, statement.AccountSuffix, ToItem(m))))
            .ToList();
        var keys = keyed.Select(k => k.Key).ToList();

        var knownKeys = new HashSet<string>(
            await _context.Expenses.Where(e => e.UserId == userId && e.ImportKey != null && keys.Contains(e.ImportKey)).Select(e => e.ImportKey!).ToListAsync(ct));
        knownKeys.UnionWith(
            await _context.Incomes.Where(i => i.UserId == userId && i.ImportKey != null && keys.Contains(i.ImportKey)).Select(i => i.ImportKey!).ToListAsync(ct));

        // Lo registrado a mano en las mismas fechas: un gasto o ingreso del mismo día y monto es un probable duplicado. Se mira tanto
        // la fecha de operación como la fecha valor (la de una compra con tarjeta suele ser la real, anterior a la que anota el banco).
        var allDates = statement.Movements.SelectMany(m => new[] { m.OperationDate, m.ValueDate }).ToList();
        var from = allDates.Count > 0 ? AsUtcDay(allDates.Min()) : AsUtcDay(statement.PeriodEnd);
        var to = allDates.Count > 0 ? AsUtcDay(allDates.Max()).AddDays(1) : from.AddDays(1);
        var manualExpenses = (await _context.Expenses
                .Where(e => e.UserId == userId && e.ImportKey == null && e.ExpenseDate >= from && e.ExpenseDate < to)
                .Select(e => new { e.ExpenseDate, e.GrossAmount })
                .ToListAsync(ct))
            .Select(e => (DateOnly.FromDateTime(e.ExpenseDate), e.GrossAmount)).ToHashSet();
        var manualIncomes = (await _context.Incomes
                .Where(i => i.UserId == userId && i.ImportKey == null && i.IsReceived && i.IncomeDate >= from && i.IncomeDate < to)
                .Select(i => new { i.IncomeDate, i.TotalAmount })
                .ToListAsync(ct))
            .Select(i => (DateOnly.FromDateTime(i.IncomeDate), i.TotalAmount)).ToHashSet();

        var movements = keyed.Select(k =>
        {
            var m = k.Movement;
            var status = knownKeys.Contains(k.Key)
                ? MovementStatus.Imported
                : IsPossibleDuplicate(m.IsDebit ? manualExpenses : manualIncomes, m)
                    ? MovementStatus.Possible
                    : MovementStatus.New;
            return new PreviewMovement(m.OperationDate, m.ValueDate, m.RawDescription, m.Description, m.Amount, m.IsDebit, m.BalanceAfter,
                m.BalanceOk, m.OriginalCurrency, m.OriginalAmount, m.ExchangeRate, status);
        }).ToList();

        var periodStart = movements.Count > 0 ? movements.Min(m => m.OperationDate) : statement.PeriodEnd;
        return new StatementPreviewResponse(statement.Bank, statement.AccountType, statement.AccountSuffix, periodStart, statement.PeriodEnd,
            statement.OpeningBalance, statement.ClosingBalance, statement.TotalsOk, statement.Warnings, movements);
    }

    private static bool IsPossibleDuplicate(HashSet<(DateOnly, decimal)> manual, ParsedMovement m) =>
        manual.Contains((m.OperationDate, m.Amount)) || manual.Contains((m.ValueDate, m.Amount));

    private static ConfirmImportItem ToItem(ParsedMovement m) =>
        new(m.OperationDate, m.ValueDate, m.RawDescription, m.Description, m.Amount, m.IsDebit, m.BalanceAfter, null,
            m.OriginalCurrency, m.OriginalAmount, m.ExchangeRate);

    // --- Confirmar ---

    public async Task<ConfirmImportResponse> ConfirmAsync(Guid userId, ConfirmImportRequest request, DateOnly today, CancellationToken ct = default)
    {
        await EnsurePenAccountAsync(userId, ct);
        if (!StatementParsers.Supported.Contains(request.Bank))
            throw new StatementException("unsupported_bank", "Ese banco todavía no está disponible para importar.", 400);
        if (request.AccountSuffix.Length != 4 || !request.AccountSuffix.All(char.IsDigit))
            throw new StatementException("invalid_request", "Los datos de la cuenta no son válidos.", 400);
        if (request.Items.Count == 0)
            throw new StatementException("invalid_request", "No hay movimientos para importar.", 400);
        if (request.Items.Count > MaxItems)
            throw new StatementException("invalid_request", $"Se pueden importar hasta {MaxItems} movimientos a la vez.", 400);

        var oldest = new DateOnly(2000, 1, 1);
        var newest = today.AddDays(1);
        foreach (var item in request.Items)
        {
            if (item.Amount <= 0 || item.Amount > 100_000_000m || Math.Round(item.Amount, 2) != item.Amount)
                throw new StatementException("invalid_request", "Hay un movimiento con un monto que no es válido.", 400);
            if (item.OperationDate < oldest || item.OperationDate > newest || item.ValueDate < oldest || item.ValueDate > newest)
                throw new StatementException("invalid_request", "Hay un movimiento con una fecha que no es válida.", 400);
            if (string.IsNullOrWhiteSpace(item.RawDescription) || item.RawDescription.Length > 400 || string.IsNullOrWhiteSpace(item.Description))
                throw new StatementException("invalid_request", "Hay un movimiento sin descripción válida.", 400);
            if (item.IsDebit && item.CategoryId == null)
                throw new StatementException("invalid_request", "Elige una categoría para cada gasto que vas a importar.", 400);
            if (item.OriginalAmount is <= 0 || item.ExchangeRate is <= 0)
                throw new StatementException("invalid_request", "Hay un movimiento con datos de moneda que no son válidos.", 400);
        }

        var categoryIds = request.Items.Where(i => i.IsDebit).Select(i => i.CategoryId!.Value).Distinct().ToList();
        var validCategories = await _context.Categories
            .Where(c => categoryIds.Contains(c.Id) && (c.IsDefault || c.UserId == userId))
            .Select(c => c.Id).ToListAsync(ct);
        if (validCategories.Count != categoryIds.Count)
            throw new StatementException("invalid_request", "Una de las categorías elegidas no existe.", 400);

        await using var transaction = await _context.Database.BeginTransactionAsync(ct);
        try
        {
            // El mismo bloqueo por usuario que usan las suscripciones: nadie más mueve la billetera mientras se importa
            await _context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({"subscriptions:" + userId}))", ct);

            var keyed = request.Items.Select(i => (Item: i, Key: KeyOf(request.Bank, request.AccountSuffix, i))).ToList();
            var keys = keyed.Select(k => k.Key).ToList();
            var known = new HashSet<string>(
                await _context.Expenses.Where(e => e.UserId == userId && e.ImportKey != null && keys.Contains(e.ImportKey)).Select(e => e.ImportKey!).ToListAsync(ct));
            known.UnionWith(
                await _context.Incomes.Where(i => i.UserId == userId && i.ImportKey != null && keys.Contains(i.ImportKey)).Select(i => i.ImportKey!).ToListAsync(ct));

            // El banco del estado de cuenta es el banco de todos sus movimientos: se usa el que el usuario ya tenga con ese
            // nombre (sin distinguir mayúsculas) o se crea
            var bankName = request.Bank.Trim();
            var bankLower = bankName.ToLower();
            var bank = await _context.Banks.FirstOrDefaultAsync(b => b.UserId == userId && b.Name.ToLower() == bankLower, ct);
            if (bank == null)
            {
                bank = new Bank { Name = bankName, UserId = userId };
                _context.Banks.Add(bank);
            }

            int expenses = 0, incomes = 0, skipped = 0;
            foreach (var (item, key) in keyed)
            {
                // Ya importado antes, o repetido dentro de esta misma petición
                if (!known.Add(key))
                {
                    skipped++;
                    continue;
                }

                var description = item.Description.Trim();
                if (description.Length > 120) description = description[..120];

                if (item.IsDebit)
                {
                    _context.Expenses.Add(new Expense
                    {
                        Description = description,
                        GrossAmount = item.Amount,
                        CalculateIgv = false,
                        IgvAmount = 0m,
                        ExpenseDate = AsUtcDay(item.OperationDate),
                        CategoryId = item.CategoryId!.Value,
                        UserId = userId,
                        IsImported = true,
                        ImportKey = key,
                        BankId = bank.Id,
                        OriginalCurrency = item.OriginalCurrency?.Trim().ToUpperInvariant(),
                        OriginalAmount = item.OriginalAmount,
                        ExchangeRate = item.ExchangeRate,
                    });
                    expenses++;
                }
                else
                {
                    _context.Incomes.Add(new Income
                    {
                        Description = description,
                        TotalAmount = item.Amount,
                        SavingsPercentage = 0m,
                        SavingsAmount = 0m,
                        SpendableAmount = item.Amount,
                        IncomeDate = AsUtcDay(item.OperationDate),
                        IsReceived = true,
                        UserId = userId,
                        IsImported = true,
                        ImportKey = key,
                        BankId = bank.Id,
                    });
                    incomes++;
                }
            }

            decimal? spendable = null;
            if (request.AdjustBalance)
            {
                var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId, ct);
                if (wallet == null)
                {
                    wallet = new Wallet { UserId = userId };
                    _context.Wallets.Add(wallet);
                }
                wallet.SpendableBalance = Math.Round(request.ClosingBalance, 2);
                wallet.UpdatedAt = DateTime.UtcNow;
                spendable = wallet.SpendableBalance;
            }

            await _context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return new ConfirmImportResponse(expenses, incomes, skipped, spendable);
        }
        catch
        {
            _context.ChangeTracker.Clear();
            throw;
        }
    }
}
