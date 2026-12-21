using lifeDashboard.data;
using lifeDashboard.features.Money;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Finance;

// Error de negocio con el código HTTP que debe devolver el controlador
public class SubscriptionException : Exception
{
    public int StatusCode { get; }

    public SubscriptionException(int statusCode, string message) : base(message) => StatusCode = statusCode;
}

// Lógica de las suscripciones: crear, cobrar (automático o confirmado a mano), omitir, pausar y eliminar.
//
// Un cobro se registra como un gasto normal (descuenta del saldo disponible) y la suscripción avanza su
// NextDueDate al mes siguiente. Todo lo que cambia saldos o fechas de un usuario corre en una transacción con un
// bloqueo por usuario, y el gasto lleva (SubscriptionId, SubscriptionDueDate) único: así el proceso de fondo, las
// peticiones y los dobles toques nunca registran dos veces el mismo cobro.
//
// Una suscripción puede estar en otra moneda que la principal del usuario (Netflix en dólares): su monto (y el precio y las cuotas
// de una compra a cuotas) están en esa moneda y cada cobro se convierte con el tipo de cambio del día en que se cobra.
public class SubscriptionService
{
    private const int MaxOccurrencesPerRun = 500;

    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SubscriptionService> _logger;
    private readonly MoneyService _money;

    public SubscriptionService(AppDbContext context, IConfiguration configuration, ILogger<SubscriptionService> logger, MoneyService money)
    {
        _context = context;
        _configuration = configuration;
        _logger = logger;
        _money = money;
    }

    // "Hoy" del usuario. El servidor no conoce su zona horaria: la app es de Perú (UTC-5, sin horario de verano).
    // Se puede cambiar con Subscriptions:UtcOffsetHours en la configuración.
    public DateTime Today =>
        SubscriptionSchedule.AsDay(DateTime.UtcNow.AddHours(_configuration.GetValue("Subscriptions:UtcOffsetHours", -5.0)));

    public static decimal Igv(decimal gross) => Math.Round(gross * 0.18m / 1.18m, 2);

    // Una compra a cuotas ya pagada del todo
    private static bool IsCompleted(Subscription s) => s.TotalInstallments is int total && s.InstallmentsDone >= total;

    // La moneda principal del usuario y, de cada otra moneda que usen sus suscripciones, cuánto vale 1 hoy en la principal.
    // Una moneda sin tipo de cambio hoy no aparece en ToMain.
    public sealed record RateContext(string Main, IReadOnlyDictionary<string, decimal> ToMain);

    public async Task<RateContext> RateContextAsync(Guid userId, IEnumerable<Subscription> subscriptions, CancellationToken ct = default)
    {
        var main = await _money.GetMainCurrencyAsync(userId, ct);
        var toMain = new Dictionary<string, decimal>();
        foreach (var currency in subscriptions.Select(s => s.Currency).Where(c => c != null && c != main).Distinct())
        {
            if (await _money.RateToMainAsync(currency!, main, ct) is decimal rate) toMain[currency!] = rate;
        }
        return new RateContext(main, toMain);
    }

    public SubscriptionResponse ToResponse(Subscription s, RateContext rates)
    {
        var today = Today;
        var completed = IsCompleted(s);
        var due = s.IsActive && !completed && s.NextDueDate <= today;
        var status = completed ? "completed" : !s.IsActive ? "paused" : !due ? "scheduled" : s.AutoCharge ? "insufficient" : "due";

        var pending = due ? SubscriptionSchedule.CountDue(s.NextDueDate, s.DayOfMonth, today) : 0;
        Installments.Summary? plan = null;
        if (s.TotalInstallments is int total)
        {
            pending = Math.Min(pending, Math.Max(total - s.InstallmentsDone, 0));
            plan = Installments.Summarize(s.GrossAmount, total, s.InstallmentsDone, s.Principal);
        }

        decimal? currentRate = null;
        decimal? mainAmount = s.GrossAmount;
        if (s.Currency != null)
        {
            currentRate = rates.ToMain.TryGetValue(s.Currency, out var rate) ? rate : null;
            mainAmount = currentRate is decimal known ? Math.Round(s.GrossAmount * known, 2, MidpointRounding.AwayFromZero) : null;
        }

        return new SubscriptionResponse(
            s.Id,
            s.Description,
            s.GrossAmount,
            s.CalculateIgv,
            s.CalculateIgv ? Igv(s.GrossAmount) : 0m,
            s.DayOfMonth,
            s.AutoCharge,
            s.IsActive,
            s.NextDueDate,
            pending,
            status,
            s.CategoryId,
            s.Category.Name,
            s.TotalInstallments,
            s.InstallmentsDone,
            s.Principal,
            plan?.RemainingDebt ?? 0m,
            plan?.TotalInterest,
            plan?.RemainingInterest,
            plan?.AnnualRatePercent,
            s.BankId,
            s.Bank?.Name,
            s.Currency ?? rates.Main,
            mainAmount,
            currentRate,
            s.CreditCardId,
            s.CreditCard?.Name
        );
    }

    private async Task<SubscriptionResponse> RespondAsync(Subscription s, CancellationToken ct) =>
        ToResponse(s, await RateContextAsync(s.UserId, new[] { s }, ct));

    // --- Cobros automáticos ---

    // Registra los cobros automáticos que ya vencieron de un usuario. Si no alcanza el saldo, el cobro se queda
    // pendiente (estado "insufficient") y se reintenta en la próxima pasada. Devuelve cuántos registró.
    public async Task<int> ProcessDueAsync(Guid userId, CancellationToken ct = default)
    {
        var today = Today;
        var anyDue = await _context.Subscriptions
            .AnyAsync(s => s.UserId == userId && s.IsActive && s.AutoCharge && s.NextDueDate <= today, ct);
        if (!anyDue) return 0;

        return await InTransactionAsync(userId, () => ChargeDueAsync(userId, today, ct), ct);
    }

    // Pasada de fondo: todos los usuarios con cobros automáticos vencidos
    public async Task<int> ProcessAllDueAsync(CancellationToken ct = default)
    {
        var today = Today;
        var userIds = await _context.Subscriptions
            .Where(s => s.IsActive && s.AutoCharge && s.NextDueDate <= today)
            .Select(s => s.UserId)
            .Distinct()
            .ToListAsync(ct);

        var total = 0;
        foreach (var userId in userIds)
        {
            try
            {
                total += await ProcessDueAsync(userId, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError("No se pudieron procesar las suscripciones de un usuario. Tipo de error: {ErrorType}", ex.GetType().Name);
            }
            _context.ChangeTracker.Clear();
        }
        return total;
    }

    private async Task<int> ChargeDueAsync(Guid userId, DateTime today, CancellationToken ct)
    {
        var subscriptions = await _context.Subscriptions
            .Where(s => s.UserId == userId && s.IsActive && s.AutoCharge && s.NextDueDate <= today)
            .ToListAsync(ct);
        if (subscriptions.Count == 0) return 0;

        var main = await _money.GetMainCurrencyAsync(userId, ct);
        var wallet = await GetOrCreateWalletAsync(userId, ct);
        var cards = await LoadCardsAsync(subscriptions, ct);
        var blocked = new HashSet<Guid>();
        var charged = 0;

        // Los cobros se atienden por orden de fecha entre todas las suscripciones: si el saldo (o la línea de crédito de su
        // tarjeta) no alcanza para todos, se paga primero lo más antiguo. Una suscripción sin saldo se detiene, las demás siguen.
        while (charged < MaxOccurrencesPerRun)
        {
            var next = subscriptions
                .Where(s => s.IsActive && s.NextDueDate <= today && !blocked.Contains(s.Id))
                .OrderBy(s => s.NextDueDate)
                .FirstOrDefault();
            if (next == null) break;

            // En otra moneda se cobra lo que valga hoy; sin tipo de cambio el cobro espera, como si faltara saldo
            var conversion = await TryConvertAsync(main, next, ct);
            var card = next.CreditCardId != null ? cards.GetValueOrDefault(next.CreditCardId.Value) : null;
            var available = card != null ? card.CreditLine - card.Balance : wallet.SpendableBalance;
            if (conversion == null || available < conversion.MainAmount)
            {
                blocked.Add(next.Id);
                continue;
            }

            Register(next, wallet, card, conversion, next.NextDueDate);
            Advance(next);
            charged++;
        }

        if (charged > 0)
        {
            wallet.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync(ct);
        }
        return charged;
    }

    // Las tarjetas de crédito que usan estas suscripciones, para no cargarlas una por una dentro del bucle de cobros
    private async Task<Dictionary<Guid, CreditCard>> LoadCardsAsync(IEnumerable<Subscription> subscriptions, CancellationToken ct)
    {
        var ids = subscriptions.Where(s => s.CreditCardId != null).Select(s => s.CreditCardId!.Value).Distinct().ToList();
        if (ids.Count == 0) return new Dictionary<Guid, CreditCard>();
        return (await _context.CreditCards.Where(c => ids.Contains(c.Id)).ToListAsync(ct)).ToDictionary(c => c.Id);
    }

    // Lo que cuesta hoy un cobro de la suscripción, en la moneda principal. null si no hay tipo de cambio para su moneda.
    private async Task<Conversion?> TryConvertAsync(string main, Subscription subscription, CancellationToken ct)
    {
        try
        {
            return await _money.ConvertAsync(main, subscription.Currency, subscription.GrossAmount, null, ct);
        }
        catch (MoneyException)
        {
            return null;
        }
    }

    // --- Operaciones del usuario ---

    public async Task<List<SubscriptionResponse>> ListAsync(Guid userId, CancellationToken ct = default)
    {
        await ProcessDueAsync(userId, ct);

        var subscriptions = await _context.Subscriptions
            .Include(s => s.Category)
            .Include(s => s.Bank)
            .Include(s => s.CreditCard)
            .Where(s => s.UserId == userId)
            .OrderByDescending(s => s.IsActive)
            .ThenBy(s => s.NextDueDate)
            .ToListAsync(ct);

        var rates = await RateContextAsync(userId, subscriptions, ct);
        return subscriptions.Select(s => ToResponse(s, rates)).ToList();
    }

    public Task<SubscriptionResponse> CreateAsync(Guid userId, CreateSubscriptionRequest request, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var (description, amount) = ValidateBasics(request.Description, request.GrossAmount);
            await EnsureCategoryAsync(userId, request.CategoryId, ct);

            var main = await _money.GetMainCurrencyAsync(userId, ct);
            var currency = await ResolveCurrencyAsync(main, request.Currency, ct);
            if (request.CalculateIgv && (main != Currencies.Default || currency != null))
                throw new SubscriptionException(400, "El IGV solo se calcula en soles.");

            var today = Today;
            var firstDue = SubscriptionSchedule.AsDay(request.FirstDueDate);
            if (firstDue < today)
                throw new SubscriptionException(400, request.TotalInstallments != null
                    ? "La fecha de la próxima cuota no puede ser anterior a hoy."
                    : "La fecha del primer cobro no puede ser anterior a hoy.");

            if (request.BankId != null && request.CreditCardId != null)
                throw new SubscriptionException(400, "Elige un banco o una tarjeta de crédito, no los dos.");

            var principal = ValidateInstallments(request, amount);
            await EnsureBankAsync(userId, request.BankId, ct);
            await EnsureCreditCardAsync(userId, request.CreditCardId, ct);

            var subscription = new Subscription
            {
                Description = description,
                GrossAmount = amount,
                CalculateIgv = request.CalculateIgv,
                Currency = currency,
                DayOfMonth = firstDue.Day,
                AutoCharge = request.AutoCharge,
                NextDueDate = firstDue,
                TotalInstallments = request.TotalInstallments,
                InstallmentsDone = request.TotalInstallments != null ? request.PaidInstallments : 0,
                Principal = principal,
                BankId = request.BankId,
                CreditCardId = request.CreditCardId,
                CategoryId = request.CategoryId,
                UserId = userId
            };
            _context.Subscriptions.Add(subscription);
            await _context.SaveChangesAsync(ct);

            // Un cobro automático que empieza hoy se registra de una vez
            if (subscription.AutoCharge && firstDue <= today) await ChargeDueAsync(userId, today, ct);

            return await RespondAsync(await LoadAsync(userId, subscription.Id, ct), ct);
        }, ct);

    public Task<SubscriptionResponse> UpdateAsync(Guid userId, Guid id, UpdateSubscriptionRequest request, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var subscription = await LoadAsync(userId, id, ct);
            var (description, amount) = ValidateBasics(request.Description, request.GrossAmount);
            await EnsureCategoryAsync(userId, request.CategoryId, ct);

            if (IsCompleted(subscription))
                throw new SubscriptionException(400, "Esta compra a cuotas ya se terminó de pagar.");
            // El valor de la cuota y el número de cuotas definen la deuda: para cambiarlos se elimina el plan y se crea de nuevo
            if (subscription.TotalInstallments != null && amount != subscription.GrossAmount)
                throw new SubscriptionException(400, "El valor de la cuota no se puede cambiar. Elimina el plan y créalo de nuevo con los datos correctos.");
            // La moneda de la suscripción no cambia (el monto está escrito en ella); el IGV solo existe en soles
            if (request.CalculateIgv && (subscription.Currency != null || await _money.GetMainCurrencyAsync(userId, ct) != Currencies.Default))
                throw new SubscriptionException(400, "El IGV solo se calcula en soles.");

            var today = Today;
            var due = SubscriptionSchedule.AsDay(request.NextDueDate);
            if (due != subscription.NextDueDate)
            {
                if (due < today)
                    throw new SubscriptionException(400, "La fecha del próximo cobro no puede ser anterior a hoy.");
                // El día solo cambia si el usuario eligió otra fecha (la fecha actual puede ser un 28 por ser fin de mes)
                subscription.NextDueDate = due;
                subscription.DayOfMonth = due.Day;
            }

            if (request.BankId != null && request.CreditCardId != null)
                throw new SubscriptionException(400, "Elige un banco o una tarjeta de crédito, no los dos.");

            subscription.Description = description;
            subscription.GrossAmount = amount;
            subscription.CalculateIgv = request.CalculateIgv;
            subscription.CategoryId = request.CategoryId;
            subscription.AutoCharge = request.AutoCharge;
            await EnsureBankAsync(userId, request.BankId, ct);
            subscription.BankId = request.BankId;
            await EnsureCreditCardAsync(userId, request.CreditCardId, ct);
            subscription.CreditCardId = request.CreditCardId;
            subscription.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync(ct);

            if (subscription.IsActive && subscription.AutoCharge && subscription.NextDueDate <= today)
                await ChargeDueAsync(userId, today, ct);

            return await RespondAsync(await LoadAsync(userId, id, ct), ct);
        }, ct);

    // Pausar no borra nada. Al reanudar, los cobros que se saltaron durante la pausa no se cobran: sigue desde el próximo.
    public Task<SubscriptionResponse> SetActiveAsync(Guid userId, Guid id, bool isActive, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var subscription = await LoadAsync(userId, id, ct);
            if (subscription.TotalInstallments != null)
                throw new SubscriptionException(400, "Las compras a cuotas no se pausan: se pagan hasta la última cuota.");
            if (subscription.IsActive != isActive)
            {
                subscription.IsActive = isActive;
                if (isActive) subscription.NextDueDate = SubscriptionSchedule.OnOrAfter(Today, subscription.DayOfMonth);
                subscription.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync(ct);
            }
            return await RespondAsync(subscription, ct);
        }, ct);

    // Elimina la suscripción. Los gastos que ya generó se conservan (solo pierden el enlace).
    public Task DeleteAsync(Guid userId, Guid id, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var subscription = await LoadAsync(userId, id, ct);
            _context.Subscriptions.Remove(subscription);
            await _context.SaveChangesAsync(ct);
            return true;
        }, ct);

    // El usuario confirma un cobro a mano. Sirve el próximo cobro (el pendiente, o el siguiente si paga por adelantado)
    // y se registra con la fecha en que pagó de verdad.
    public Task<SubscriptionResponse> ConfirmAsync(Guid userId, Guid id, DateTime dueDate, DateTime? paidDate, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var subscription = await LoadAsync(userId, id, ct);
            EnsureCurrentOccurrence(subscription, dueDate);

            var today = Today;
            var paid = paidDate.HasValue ? SubscriptionSchedule.AsDay(paidDate.Value) : today;
            if (paid > today)
                throw new SubscriptionException(400, "La fecha de pago no puede ser futura.");

            var main = await _money.GetMainCurrencyAsync(userId, ct);
            var conversion = await TryConvertAsync(main, subscription, ct)
                ?? throw new SubscriptionException(400, $"No tenemos el tipo de cambio de {subscription.Currency} a {main} en este momento. Inténtalo más tarde.");

            var wallet = await GetOrCreateWalletAsync(userId, ct);
            var card = subscription.CreditCardId != null
                ? await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == subscription.CreditCardId, ct)
                : null;

            if (card != null)
            {
                var available = card.CreditLine - card.Balance;
                if (conversion.MainAmount > available)
                {
                    throw new SubscriptionException(400,
                        $"Supera tu línea de crédito disponible. Intentas gastar {Currencies.Format(conversion.MainAmount, main)}, pero te quedan {Currencies.Format(available, main)}.");
                }
            }
            else if (conversion.MainAmount > wallet.SpendableBalance)
            {
                throw new SubscriptionException(400,
                    $"Presupuesto insuficiente. Intentas gastar {Currencies.Format(conversion.MainAmount, main)}, pero tu saldo disponible es de {Currencies.Format(wallet.SpendableBalance, main)}.");
            }

            Register(subscription, wallet, card, conversion, paid, subscription.NextDueDate);
            Advance(subscription);
            wallet.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync(ct);

            return await RespondAsync(subscription, ct);
        }, ct);

    // Salta un cobro sin registrar gasto (ej. cancelaste el servicio este mes)
    public Task<SubscriptionResponse> SkipAsync(Guid userId, Guid id, DateTime dueDate, CancellationToken ct = default) =>
        InTransactionAsync(userId, async () =>
        {
            var subscription = await LoadAsync(userId, id, ct);
            if (subscription.TotalInstallments != null)
                throw new SubscriptionException(400, "Una cuota no se puede omitir. Si ya la pagaste, confírmala.");
            EnsureCurrentOccurrence(subscription, dueDate);

            subscription.NextDueDate = SubscriptionSchedule.Next(subscription.NextDueDate, subscription.DayOfMonth);
            subscription.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync(ct);

            return await RespondAsync(subscription, ct);
        }, ct);

    // --- Ayudas ---

    // Comprueba la moneda pedida y devuelve la que se guarda: null si es la principal. Una moneda distinta necesita tener hoy un
    // tipo de cambio (cada cobro lo usa).
    private async Task<string?> ResolveCurrencyAsync(string main, string? requested, CancellationToken ct)
    {
        var code = Currencies.Normalize(requested);
        if (code.Length == 0 || code == main) return null;
        if (!Currencies.IsValid(code))
            throw new SubscriptionException(400, "La moneda elegida no existe.");
        if (await _money.RateToMainAsync(code, main, ct) == null)
            throw new SubscriptionException(400, $"No tenemos el tipo de cambio de {code} a {main} en este momento. Inténtalo más tarde.");
        return code;
    }

    // El gasto del cobro: en la moneda principal, y si la suscripción es en otra, con el monto original y el cambio que se aplicó.
    // Con tarjeta de crédito, el cobro aumenta su deuda y no toca la billetera (la plata no salió de tu bolsillo todavía).
    private void Register(Subscription subscription, Wallet wallet, CreditCard? card, Conversion conversion, DateTime expenseDate, DateTime? dueDate = null)
    {
        // Cada cuota queda en los gastos con su número ("Laptop (cuota 3/12)")
        var description = subscription.TotalInstallments is int total
            ? $"{subscription.Description} (cuota {subscription.InstallmentsDone + 1}/{total})"
            : subscription.Description;

        _context.Expenses.Add(new Expense
        {
            Description = description,
            GrossAmount = conversion.MainAmount,
            CalculateIgv = subscription.CalculateIgv,
            IgvAmount = subscription.CalculateIgv ? Igv(conversion.MainAmount) : 0m,
            ExpenseDate = expenseDate,
            CategoryId = subscription.CategoryId,
            BankId = subscription.BankId,
            CreditCardId = subscription.CreditCardId,
            UserId = subscription.UserId,
            SubscriptionId = subscription.Id,
            SubscriptionDueDate = dueDate ?? expenseDate,
            OriginalCurrency = conversion.Currency,
            OriginalAmount = conversion.OriginalAmount,
            ExchangeRate = conversion.Rate
        });

        if (card != null)
        {
            card.Balance += conversion.MainAmount;
            card.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            wallet.SpendableBalance -= conversion.MainAmount;
        }
    }

    // Pasa al siguiente cobro. En una compra a cuotas cuenta la que se acaba de pagar y, si era la última, termina el plan.
    private static void Advance(Subscription subscription)
    {
        subscription.UpdatedAt = DateTime.UtcNow;
        if (subscription.TotalInstallments is int total)
        {
            subscription.InstallmentsDone++;
            if (subscription.InstallmentsDone >= total)
            {
                subscription.IsActive = false;
                return;
            }
        }
        subscription.NextDueDate = SubscriptionSchedule.Next(subscription.NextDueDate, subscription.DayOfMonth);
    }

    private async Task EnsureBankAsync(Guid userId, Guid? bankId, CancellationToken ct)
    {
        if (bankId == null) return;
        var exists = await _context.Banks.AnyAsync(b => b.Id == bankId && b.UserId == userId, ct);
        if (!exists) throw new SubscriptionException(400, "El banco elegido no existe.");
    }

    private async Task EnsureCreditCardAsync(Guid userId, Guid? creditCardId, CancellationToken ct)
    {
        if (creditCardId == null) return;
        var exists = await _context.CreditCards.AnyAsync(c => c.Id == creditCardId && c.UserId == userId, ct);
        if (!exists) throw new SubscriptionException(400, "La tarjeta de crédito elegida no existe.");
    }

    // Comprueba los datos de una compra a cuotas y devuelve el precio al contado normalizado (null si no se dio).
    // En una suscripción normal no debe llegar nada de esto.
    private static decimal? ValidateInstallments(CreateSubscriptionRequest request, decimal payment)
    {
        if (request.TotalInstallments is not int count)
        {
            if (request.Principal != null || request.PaidInstallments != 0)
                throw new SubscriptionException(400, "El precio al contado y las cuotas pagadas solo valen en una compra a cuotas.");
            return null;
        }

        if (count < Installments.MinCount || count > Installments.MaxCount)
            throw new SubscriptionException(400, $"El número de cuotas debe estar entre {Installments.MinCount} y {Installments.MaxCount}.");
        if (request.PaidInstallments < 0 || request.PaidInstallments >= count)
            throw new SubscriptionException(400, "Las cuotas ya pagadas deben ser menos que el total (si ya pagaste todas, no hay nada que registrar).");

        if (request.Principal is not decimal raw) return null;

        var principal = Math.Round(raw, 2);
        if (principal <= 0 || principal > 100_000_000m)
            throw new SubscriptionException(400, "El precio al contado debe ser mayor a cero.");
        if (Installments.ImpliedMonthlyRate(principal, payment, count) == null)
            throw new SubscriptionException(400, "Los montos no cuadran: el precio al contado no puede ser mayor al total de las cuotas ni el interés mensual pasar del 100 %. Revisa lo que escribiste.");
        return principal;
    }

    private static void EnsureCurrentOccurrence(Subscription subscription, DateTime dueDate)
    {
        if (IsCompleted(subscription))
            throw new SubscriptionException(400, "Esta compra a cuotas ya se terminó de pagar.");
        if (!subscription.IsActive)
            throw new SubscriptionException(400, "La suscripción está pausada. Reanúdala para registrar cobros.");
        if (SubscriptionSchedule.AsDay(dueDate) != subscription.NextDueDate)
            throw new SubscriptionException(409, "Este cobro ya se registró o cambió. Actualiza la lista.");
    }

    private static (string Description, decimal Amount) ValidateBasics(string? description, decimal amount)
    {
        var text = description?.Trim() ?? string.Empty;
        if (text.Length == 0)
            throw new SubscriptionException(400, "Escribe una descripción para la suscripción.");
        if (text.Length > 120)
            throw new SubscriptionException(400, "La descripción no puede superar 120 caracteres.");

        var rounded = Math.Round(amount, 2);
        if (rounded <= 0 || rounded > 100_000_000m)
            throw new SubscriptionException(400, "El monto debe ser mayor a cero.");

        return (text, rounded);
    }

    private async Task EnsureCategoryAsync(Guid userId, Guid categoryId, CancellationToken ct)
    {
        var exists = await _context.Categories.AnyAsync(c => c.Id == categoryId && (c.IsDefault || c.UserId == userId), ct);
        if (!exists) throw new SubscriptionException(400, "La categoría elegida no existe.");
    }

    private async Task<Subscription> LoadAsync(Guid userId, Guid id, CancellationToken ct) =>
        await _context.Subscriptions.Include(s => s.Category).Include(s => s.Bank).Include(s => s.CreditCard)
            .FirstOrDefaultAsync(s => s.Id == id && s.UserId == userId, ct)
        ?? throw new SubscriptionException(404, "Suscripción no encontrada.");

    private async Task<Wallet> GetOrCreateWalletAsync(Guid userId, CancellationToken ct)
    {
        var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId, ct);
        if (wallet == null)
        {
            wallet = new Wallet { UserId = userId };
            _context.Wallets.Add(wallet);
            await _context.SaveChangesAsync(ct);
        }
        return wallet;
    }

    // Todo lo que cambia saldos o fechas de un usuario se serializa con un bloqueo por usuario que dura lo que la transacción
    private async Task<T> InTransactionAsync<T>(Guid userId, Func<Task<T>> work, CancellationToken ct)
    {
        // Si el llamador ya abrió una transacción (y su bloqueo), solo se ejecuta el trabajo
        if (_context.Database.CurrentTransaction != null) return await work();

        await using var transaction = await _context.Database.BeginTransactionAsync(ct);
        try
        {
            await _context.Database.ExecuteSqlInterpolatedAsync(
                $"SELECT pg_advisory_xact_lock(hashtext({"subscriptions:" + userId}))", ct);
            var result = await work();
            await transaction.CommitAsync(ct);
            return result;
        }
        catch
        {
            // Lo que quedó a medias en memoria no debe filtrarse a lo que siga en la misma petición
            _context.ChangeTracker.Clear();
            throw;
        }
    }
}
