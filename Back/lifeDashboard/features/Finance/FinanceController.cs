using System.Security.Claims;
using lifeDashboard.data;
using lifeDashboard.features.Money;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Finance;

[Authorize]
[ApiController]
[Route("api/[controller]")]
[ServiceFilter(typeof(SubscriptionCatchUpFilter))]
public class FinanceController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly SubscriptionService _subscriptions;
    private readonly MoneyService _money;

    public FinanceController(AppDbContext context, SubscriptionService subscriptions, MoneyService money)
    {
        _context = context;
        _subscriptions = subscriptions;
        _money = money;
    }

    // Un error de monedas (monto, moneda o tipo de cambio que no valen) como respuesta HTTP
    private IActionResult MoneyFail(MoneyException ex) => StatusCode(ex.StatusCode, new { message = ex.Message, code = ex.Code });

    private Guid GetUserId()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.Parse(userIdClaim!);
    }

    // Obtener o crear automáticamente la Billetera del usuario
    private async Task<Wallet> GetOrCreateWalletAsync(Guid userId)
    {
        var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.UserId == userId);
        if (wallet == null)
        {
            wallet = new Wallet { UserId = userId };
            _context.Wallets.Add(wallet);
            await _context.SaveChangesAsync();
        }
        return wallet;
    }

    // El IGV es un impuesto peruano: solo se calcula si la moneda principal es el sol y el gasto también es en soles
    private static bool IgvAllowed(bool calculateIgv, string main, Conversion conversion) =>
        !calculateIgv || (main == Currencies.Default && conversion.Currency == null);

    // --- BILLETERA Y SALDOS ---

    [HttpGet("wallet")]
    public async Task<IActionResult> GetWallet()
    {
        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        return Ok(new WalletResponse(
            wallet.SpendableBalance,
            wallet.SavingsBalance,
            wallet.SpendableBalance + wallet.SavingsBalance
        ));
    }

    [HttpPost("wallet/transfer")]
    public async Task<IActionResult> TransferFunds([FromBody] TransferSavingsRequest request)
    {
        if (request.Amount <= 0)
            return BadRequest(new { message = "El monto a traspasar debe ser mayor a cero." });

        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        if (request.MoveToSpendable)
        {
            // Mover de Ahorros -> Gastos
            if (wallet.SavingsBalance < request.Amount)
                return BadRequest(new { message = "No tienes suficiente dinero ahorrado para realizar esta transferencia." });

            wallet.SavingsBalance -= request.Amount;
            wallet.SpendableBalance += request.Amount;
        }
        else
        {
            // Mover de Gastos -> Ahorros
            if (wallet.SpendableBalance < request.Amount)
                return BadRequest(new { message = "No tienes suficiente saldo disponible para enviar a ahorros." });

            wallet.SpendableBalance -= request.Amount;
            wallet.SavingsBalance += request.Amount;
        }

        wallet.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new WalletResponse(
            wallet.SpendableBalance,
            wallet.SavingsBalance,
            wallet.SpendableBalance + wallet.SavingsBalance
        ));
    }

    // Fija a mano el saldo de ahorro. No toca el saldo disponible, así que el total sube o baja la diferencia.
    [HttpPut("wallet/savings")]
    public async Task<IActionResult> SetSavingsBalance([FromBody] SetSavingsRequest request)
    {
        if (request.SavingsBalance < 0)
            return BadRequest(new { message = "El saldo de ahorro no puede ser negativo." });

        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        wallet.SavingsBalance = Math.Round(request.SavingsBalance, 2);
        wallet.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new WalletResponse(
            wallet.SpendableBalance,
            wallet.SavingsBalance,
            wallet.SpendableBalance + wallet.SavingsBalance
        ));
    }

    // --- INGRESOS ---

    [HttpGet("incomes")]
    public async Task<IActionResult> GetIncomes()
    {
        var userId = GetUserId();
        var incomes = await _context.Incomes
            .Where(i => i.UserId == userId)
            .OrderByDescending(i => i.IncomeDate)
            .Select(i => new IncomeResponse(
                i.Id,
                i.Description,
                i.TotalAmount,
                i.SavingsPercentage,
                i.SavingsAmount,
                i.SpendableAmount,
                i.IncomeDate,
                i.IsReceived,
                i.IsImported,
                i.BankId,
                i.Bank != null ? i.Bank.Name : null,
                i.OriginalCurrency,
                i.OriginalAmount,
                i.ExchangeRate
            ))
            .ToListAsync();

        return Ok(incomes);
    }

    [HttpPost("incomes")]
    public async Task<IActionResult> CreateIncome([FromBody] CreateIncomeRequest request)
    {
        var userId = GetUserId();
        var (bankOk, bankName) = await CheckBankAsync(userId, request.BankId);
        if (!bankOk) return BadRequest(new { message = "El banco elegido no existe." });

        var wallet = await GetOrCreateWalletAsync(userId);

        if (request.SavingsPercentage < 0 || request.SavingsPercentage > 100)
            return BadRequest(new { message = "El porcentaje de ahorro debe estar entre 0 y 100." });

        // El monto se escribe en la moneda elegida y se guarda convertido a la principal (con el original y el tipo de cambio usado)
        Conversion conversion;
        try
        {
            conversion = await _money.ConvertAsync(await _money.GetMainCurrencyAsync(userId), request.Currency, request.TotalAmount, request.ExchangeRate);
        }
        catch (MoneyException ex)
        {
            return MoneyFail(ex);
        }

        // Calcular montos de ahorro y disponible
        decimal savingsAmount = Math.Round(conversion.MainAmount * (request.SavingsPercentage / 100m), 2);
        decimal spendableAmount = conversion.MainAmount - savingsAmount;

        var income = new Income
        {
            Description = request.Description,
            TotalAmount = conversion.MainAmount,
            SavingsPercentage = request.SavingsPercentage,
            SavingsAmount = savingsAmount,
            SpendableAmount = spendableAmount,
            IncomeDate = request.IncomeDate,
            IsReceived = request.IsReceived,
            BankId = request.BankId,
            OriginalCurrency = conversion.Currency,
            OriginalAmount = conversion.OriginalAmount,
            ExchangeRate = conversion.Rate,
            UserId = userId
        };

        _context.Incomes.Add(income);

        // Si ya fue recibido, impacta inmediatamente en los saldos de la billetera
        if (request.IsReceived)
        {
            wallet.SavingsBalance += savingsAmount;
            wallet.SpendableBalance += spendableAmount;
            wallet.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();

        return Ok(new IncomeResponse(
            income.Id,
            income.Description,
            income.TotalAmount,
            income.SavingsPercentage,
            income.SavingsAmount,
            income.SpendableAmount,
            income.IncomeDate,
            income.IsReceived,
            income.IsImported,
            income.BankId,
            bankName,
            income.OriginalCurrency,
            income.OriginalAmount,
            income.ExchangeRate
        ));
    }

    // Marca como recibido un ingreso programado y reparte el dinero entre ahorro y gastos
    [HttpPost("incomes/{id:guid}/receive")]
    public async Task<IActionResult> ReceiveIncome(Guid id, [FromBody] ReceiveIncomeRequest request)
    {
        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        var income = await _context.Incomes.Include(i => i.Bank).FirstOrDefaultAsync(i => i.Id == id && i.UserId == userId);
        if (income == null) return NotFound(new { message = "Ingreso no encontrado." });
        if (income.IsReceived) return BadRequest(new { message = "Este ingreso ya fue recibido." });
        if (request.SavingsPercentage < 0 || request.SavingsPercentage > 100)
            return BadRequest(new { message = "El porcentaje de ahorro debe estar entre 0 y 100." });

        // Un ingreso en otra moneda se convierte ahora, con el tipo de cambio de hoy (o el que escriba el usuario): al programarlo
        // solo era una estimación
        if (income.OriginalCurrency != null && income.OriginalAmount is decimal original)
        {
            try
            {
                var conversion = await _money.ConvertAsync(await _money.GetMainCurrencyAsync(userId), income.OriginalCurrency, original, request.ExchangeRate);
                income.TotalAmount = conversion.MainAmount;
                income.ExchangeRate = conversion.Rate;
            }
            catch (MoneyException ex)
            {
                return MoneyFail(ex);
            }
        }

        decimal savingsAmount = Math.Round(income.TotalAmount * (request.SavingsPercentage / 100m), 2);
        decimal spendableAmount = income.TotalAmount - savingsAmount;

        income.SavingsPercentage = request.SavingsPercentage;
        income.SavingsAmount = savingsAmount;
        income.SpendableAmount = spendableAmount;
        income.IsReceived = true;

        wallet.SavingsBalance += savingsAmount;
        wallet.SpendableBalance += spendableAmount;
        wallet.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new IncomeResponse(
            income.Id,
            income.Description,
            income.TotalAmount,
            income.SavingsPercentage,
            income.SavingsAmount,
            income.SpendableAmount,
            income.IncomeDate,
            income.IsReceived,
            income.IsImported,
            income.BankId,
            income.Bank?.Name,
            income.OriginalCurrency,
            income.OriginalAmount,
            income.ExchangeRate
        ));
    }

    // Elimina un ingreso. Si ya estaba recibido, lo que repartió entre ahorro y gastos se resta de la billetera (siempre que ese
    // dinero siga ahí). Uno programado que aún no llegó, o uno importado de un estado de cuenta, nunca movió la billetera.
    [HttpDelete("incomes/{id:guid}")]
    public async Task<IActionResult> DeleteIncome(Guid id)
    {
        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        var income = await _context.Incomes.FirstOrDefaultAsync(i => i.Id == id && i.UserId == userId);
        if (income == null) return NotFound(new { message = "Ingreso no encontrado." });

        if (income.IsReceived && !income.IsImported)
        {
            var main = await _money.GetMainCurrencyAsync(userId);
            if (wallet.SpendableBalance < income.SpendableAmount)
            {
                return BadRequest(new
                {
                    message = $"No puedes eliminar este ingreso: ya usaste parte de ese dinero. Tu saldo disponible ({Currencies.Format(wallet.SpendableBalance, main)}) quedaría por debajo de cero."
                });
            }
            if (wallet.SavingsBalance < income.SavingsAmount)
            {
                return BadRequest(new
                {
                    message = $"No puedes eliminar este ingreso: ya moviste parte de lo que ahorraste con él. Tu ahorro ({Currencies.Format(wallet.SavingsBalance, main)}) quedaría por debajo de cero."
                });
            }

            wallet.SpendableBalance -= income.SpendableAmount;
            wallet.SavingsBalance -= income.SavingsAmount;
            wallet.UpdatedAt = DateTime.UtcNow;
        }

        _context.Incomes.Remove(income);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // --- CATEGORÍAS ---

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var userId = GetUserId();
        var categories = await _context.Categories
            .Where(c => c.IsDefault || c.UserId == userId)
            .Select(c => new CategoryResponse(c.Id, c.Name, c.IsDefault))
            .ToListAsync();

        return Ok(categories);
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequest request)
    {
        var userId = GetUserId();
        var category = new Category
        {
            Name = request.Name,
            IsDefault = false,
            UserId = userId
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return Ok(new CategoryResponse(category.Id, category.Name, category.IsDefault));
    }

    // --- BANCOS (los crea cada usuario, como las categorías) ---

    [HttpGet("banks")]
    public async Task<IActionResult> GetBanks()
    {
        var userId = GetUserId();
        var banks = await _context.Banks
            .Where(b => b.UserId == userId)
            .OrderBy(b => b.Name)
            .Select(b => new BankResponse(b.Id, b.Name))
            .ToListAsync();

        return Ok(banks);
    }

    [HttpPost("banks")]
    public async Task<IActionResult> CreateBank([FromBody] CreateBankRequest request)
    {
        var name = (request.Name ?? "").Trim();
        if (name.Length == 0) return BadRequest(new { message = "Escribe el nombre del banco." });
        if (name.Length > 40) return BadRequest(new { message = "El nombre del banco no puede superar 40 caracteres." });

        var userId = GetUserId();
        var lower = name.ToLower();
        if (await _context.Banks.AnyAsync(b => b.UserId == userId && b.Name.ToLower() == lower))
            return BadRequest(new { message = "Ya tienes un banco con ese nombre." });

        var bank = new Bank { Name = name, UserId = userId };
        _context.Banks.Add(bank);
        await _context.SaveChangesAsync();

        return Ok(new BankResponse(bank.Id, bank.Name));
    }

    // --- TARJETAS DE CRÉDITO (las crea cada usuario, como los bancos) ---

    [HttpGet("credit-cards")]
    public async Task<IActionResult> GetCreditCards()
    {
        var userId = GetUserId();
        var main = await _money.GetMainCurrencyAsync(userId);
        var cards = await _context.CreditCards
            .Include(c => c.Bank)
            .Where(c => c.UserId == userId)
            .OrderBy(c => c.Name)
            .ToListAsync();

        return Ok(cards.Select(c => ToCreditCardResponse(c, main, c.Bank?.Name)));
    }

    [HttpPost("credit-cards")]
    public async Task<IActionResult> CreateCreditCard([FromBody] CreateCreditCardRequest request)
    {
        var userId = GetUserId();
        var (ok, error) = ValidateCreditCard(request.Name, request.CreditLine, request.ClosingDay, request.DueDay);
        if (!ok) return BadRequest(new { message = error });

        var (bankOk, bankName) = await CheckBankAsync(userId, request.BankId);
        if (!bankOk) return BadRequest(new { message = "El banco elegido no existe." });

        var lower = request.Name.Trim().ToLower();
        if (await _context.CreditCards.AnyAsync(c => c.UserId == userId && c.Name.ToLower() == lower))
            return BadRequest(new { message = "Ya tienes una tarjeta con ese nombre." });

        var main = await _money.GetMainCurrencyAsync(userId);
        var currency = Currencies.Normalize(request.Currency);
        if (currency.Length > 0 && !Currencies.IsValid(currency))
            return BadRequest(new { message = "La moneda elegida no existe." });

        var card = new CreditCard
        {
            Name = request.Name.Trim(),
            CreditLine = Math.Round(request.CreditLine, 2),
            ClosingDay = request.ClosingDay,
            DueDay = request.DueDay,
            BankId = request.BankId,
            Currency = currency.Length > 0 && currency != main ? currency : null,
            UserId = userId
        };
        _context.CreditCards.Add(card);
        await _context.SaveChangesAsync();

        return Ok(ToCreditCardResponse(card, main, bankName));
    }

    [HttpPut("credit-cards/{id:guid}")]
    public async Task<IActionResult> UpdateCreditCard(Guid id, [FromBody] UpdateCreditCardRequest request)
    {
        var userId = GetUserId();
        var (ok, error) = ValidateCreditCard(request.Name, request.CreditLine, request.ClosingDay, request.DueDay);
        if (!ok) return BadRequest(new { message = error });

        var (bankOk, bankName) = await CheckBankAsync(userId, request.BankId);
        if (!bankOk) return BadRequest(new { message = "El banco elegido no existe." });

        var card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);
        if (card == null) return NotFound(new { message = "Tarjeta de crédito no encontrada." });

        var lower = request.Name.Trim().ToLower();
        if (await _context.CreditCards.AnyAsync(c => c.UserId == userId && c.Id != id && c.Name.ToLower() == lower))
            return BadRequest(new { message = "Ya tienes una tarjeta con ese nombre." });

        card.Name = request.Name.Trim();
        card.CreditLine = Math.Round(request.CreditLine, 2);
        card.ClosingDay = request.ClosingDay;
        card.DueDay = request.DueDay;
        card.BankId = request.BankId;
        card.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var main = await _money.GetMainCurrencyAsync(userId);
        return Ok(ToCreditCardResponse(card, main, bankName));
    }

    [HttpDelete("credit-cards/{id:guid}")]
    public async Task<IActionResult> DeleteCreditCard(Guid id)
    {
        var userId = GetUserId();
        var card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);
        if (card == null) return NotFound(new { message = "Tarjeta de crédito no encontrada." });

        // Los gastos y suscripciones que la usaban se conservan y quedan sin tarjeta (igual que al borrar un banco)
        _context.CreditCards.Remove(card);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // Pagar la tarjeta: el monto sale de la billetera (disponible o ahorro, a elección) y reduce la deuda de la tarjeta.
    // Sirve tanto para pagar el total como un monto parcial (ej. el pago mínimo que indique el banco).
    [HttpPost("credit-cards/{id:guid}/pay")]
    public async Task<IActionResult> PayCreditCard(Guid id, [FromBody] PayCreditCardRequest request)
    {
        var userId = GetUserId();
        var amount = Math.Round(request.Amount, 2);
        if (amount <= 0) return BadRequest(new { message = "El monto a pagar debe ser mayor a cero." });

        var card = await _context.CreditCards.Include(c => c.Bank).FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId);
        if (card == null) return NotFound(new { message = "Tarjeta de crédito no encontrada." });
        if (amount > card.Balance) return BadRequest(new { message = $"El monto supera lo que debes en la tarjeta ({Currencies.Format(card.Balance, card.Currency ?? await _money.GetMainCurrencyAsync(userId))})." });

        var wallet = await GetOrCreateWalletAsync(userId);
        var main = await _money.GetMainCurrencyAsync(userId);
        var source = request.FromSavings ? wallet.SavingsBalance : wallet.SpendableBalance;
        if (amount > source)
        {
            return BadRequest(new
            {
                message = $"No tienes suficiente {(request.FromSavings ? "ahorro" : "saldo disponible")}. Tienes {Currencies.Format(source, main)}."
            });
        }

        if (request.FromSavings) wallet.SavingsBalance -= amount;
        else wallet.SpendableBalance -= amount;
        card.Balance -= amount;
        wallet.UpdatedAt = DateTime.UtcNow;
        card.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(ToCreditCardResponse(card, main, card.Bank?.Name));
    }

    private static CreditCardResponse ToCreditCardResponse(CreditCard card, string mainCurrency, string? bankName) =>
        new(card.Id, card.Name, card.CreditLine, card.ClosingDay, card.DueDay, card.Currency ?? mainCurrency,
            card.Balance, card.CreditLine - card.Balance, card.BankId, bankName);

    private static (bool Ok, string? Error) ValidateCreditCard(string? name, decimal creditLine, int closingDay, int dueDay)
    {
        var text = name?.Trim() ?? string.Empty;
        if (text.Length == 0) return (false, "Escribe el nombre de la tarjeta.");
        if (text.Length > 60) return (false, "El nombre de la tarjeta no puede superar 60 caracteres.");
        if (creditLine <= 0 || creditLine > 100_000_000m) return (false, "La línea de crédito debe ser mayor a cero.");
        if (closingDay < 1 || closingDay > 31) return (false, "El día de cierre debe estar entre 1 y 31.");
        if (dueDay < 1 || dueDay > 31) return (false, "El día de pago debe estar entre 1 y 31.");
        return (true, null);
    }

    // Comprueba que el banco elegido sea del usuario. Devuelve su nombre (null si no se eligió ninguno) o Ok = false si no existe.
    private async Task<(bool Ok, string? Name)> CheckBankAsync(Guid userId, Guid? bankId)
    {
        if (bankId == null) return (true, null);
        var name = await _context.Banks.Where(b => b.Id == bankId && b.UserId == userId).Select(b => b.Name).FirstOrDefaultAsync();
        return (name != null, name);
    }

    // --- GASTOS ---

    [HttpGet("expenses")]
    public async Task<IActionResult> GetExpenses([FromQuery] int? month, [FromQuery] int? year)
    {
        var userId = GetUserId();
        var query = _context.Expenses
            .Include(e => e.Category)
            .Where(e => e.UserId == userId);

        if (month.HasValue && year.HasValue)
        {
            query = query.Where(e => e.ExpenseDate.Month == month.Value && e.ExpenseDate.Year == year.Value);
        }

        var expenses = await query
            .OrderByDescending(e => e.ExpenseDate)
            .Select(e => new ExpenseResponse(
                e.Id,
                e.Description,
                e.GrossAmount,
                e.CalculateIgv,
                e.IgvAmount,
                e.ExpenseDate,
                e.CategoryId,
                e.Category.Name,
                e.SubscriptionId,
                e.IsImported,
                e.OriginalCurrency,
                e.OriginalAmount,
                e.ExchangeRate,
                e.BankId,
                e.Bank != null ? e.Bank.Name : null,
                e.CreditCardId,
                e.CreditCard != null ? e.CreditCard.Name : null
            ))
            .ToListAsync();

        return Ok(expenses);
    }

    [HttpPost("expenses")]
    public async Task<IActionResult> CreateExpense([FromBody] CreateExpenseRequest request)
    {
        var userId = GetUserId();
        if (request.BankId != null && request.CreditCardId != null)
            return BadRequest(new { message = "Elige un banco o una tarjeta de crédito, no los dos." });
        var (bankOk, bankName) = await CheckBankAsync(userId, request.BankId);
        if (!bankOk) return BadRequest(new { message = "El banco elegido no existe." });

        CreditCard? card = null;
        if (request.CreditCardId != null)
        {
            card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == request.CreditCardId && c.UserId == userId);
            if (card == null) return BadRequest(new { message = "La tarjeta de crédito elegida no existe." });
        }

        var wallet = await GetOrCreateWalletAsync(userId);

        // El monto se escribe en la moneda elegida; lo que se guarda y se descuenta es el monto convertido a la moneda principal
        var main = await _money.GetMainCurrencyAsync(userId);
        Conversion conversion;
        try
        {
            conversion = await _money.ConvertAsync(main, request.Currency, request.GrossAmount, request.ExchangeRate);
        }
        catch (MoneyException ex)
        {
            return MoneyFail(ex);
        }
        if (!IgvAllowed(request.CalculateIgv, main, conversion))
            return BadRequest(new { message = "El IGV solo se calcula en gastos en soles.", code = "igv_not_allowed" });

        // Con tarjeta de crédito se valida contra la línea de crédito disponible (es deuda, no toca la billetera).
        // Sin tarjeta, contra el saldo disponible, como siempre.
        if (card != null)
        {
            var available = card.CreditLine - card.Balance;
            if (conversion.MainAmount > available)
            {
                return BadRequest(new
                {
                    message = $"Supera tu línea de crédito disponible. Intentas gastar {Currencies.Format(conversion.MainAmount, main)}, pero te quedan {Currencies.Format(available, main)}."
                });
            }
        }
        else if (conversion.MainAmount > wallet.SpendableBalance)
        {
            return BadRequest(new
            {
                message = $"Presupuesto insuficiente. Intentas gastar {Currencies.Format(conversion.MainAmount, main)}, pero tu saldo disponible es de {Currencies.Format(wallet.SpendableBalance, main)}."
            });
        }

        decimal igv = request.CalculateIgv
            ? Math.Round(conversion.MainAmount * 0.18m / 1.18m, 2)
            : 0m;

        var expense = new Expense
        {
            Description = request.Description,
            GrossAmount = conversion.MainAmount,
            CalculateIgv = request.CalculateIgv,
            IgvAmount = igv,
            ExpenseDate = request.ExpenseDate,
            CategoryId = request.CategoryId,
            BankId = request.BankId,
            CreditCardId = request.CreditCardId,
            OriginalCurrency = conversion.Currency,
            OriginalAmount = conversion.OriginalAmount,
            ExchangeRate = conversion.Rate,
            UserId = userId
        };

        _context.Expenses.Add(expense);

        // Con tarjeta de crédito: aumenta la deuda de la tarjeta, la billetera no se toca (la plata no salió de tu bolsillo
        // todavía). Sin tarjeta: se descuenta del saldo disponible, como siempre.
        if (card != null)
        {
            card.Balance += conversion.MainAmount;
            card.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            wallet.SpendableBalance -= conversion.MainAmount;
            wallet.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        var category = await _context.Categories.FindAsync(request.CategoryId);

        return Ok(new ExpenseResponse(
            expense.Id,
            expense.Description,
            expense.GrossAmount,
            expense.CalculateIgv,
            expense.IgvAmount,
            expense.ExpenseDate,
            expense.CategoryId,
            category?.Name ?? string.Empty,
            expense.SubscriptionId,
            OriginalCurrency: expense.OriginalCurrency,
            OriginalAmount: expense.OriginalAmount,
            ExchangeRate: expense.ExchangeRate,
            BankId: expense.BankId,
            BankName: bankName,
            CreditCardId: expense.CreditCardId,
            CreditCardName: card?.Name
        ));
    }

    [HttpPut("expenses/{id:guid}")]
    public async Task<IActionResult> UpdateExpense(Guid id, [FromBody] UpdateExpenseRequest request)
    {
        var userId = GetUserId();
        if (request.BankId != null && request.CreditCardId != null)
            return BadRequest(new { message = "Elige un banco o una tarjeta de crédito, no los dos." });
        var (bankOk, bankName) = await CheckBankAsync(userId, request.BankId);
        if (!bankOk) return BadRequest(new { message = "El banco elegido no existe." });

        var wallet = await GetOrCreateWalletAsync(userId);

        var expense = await _context.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
        if (expense == null) return NotFound(new { message = "Gasto no encontrado." });

        // Tarjeta que tenía el gasto y la que pide el formulario (pueden ser la misma, ninguna, o distintas)
        var oldCardId = expense.CreditCardId;
        CreditCard? oldCard = oldCardId != null ? await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == oldCardId) : null;
        CreditCard? newCard = request.CreditCardId == null ? null
            : request.CreditCardId == oldCardId ? oldCard
            : await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == request.CreditCardId && c.UserId == userId);
        if (request.CreditCardId != null && newCard == null)
            return BadRequest(new { message = "La tarjeta de crédito elegida no existe." });

        // El monto se escribe en la moneda elegida y se guarda convertido. Un gasto importado conserva lo que trajo del banco (su monto
        // original y el cambio que aplicó el banco): lo que se edita de él es el monto en la moneda principal.
        var main = await _money.GetMainCurrencyAsync(userId);
        Conversion conversion;
        try
        {
            conversion = expense.IsImported
                ? await _money.ConvertAsync(main, null, request.GrossAmount, null)
                : await _money.ConvertAsync(main, request.Currency, request.GrossAmount, request.ExchangeRate);
        }
        catch (MoneyException ex)
        {
            return MoneyFail(ex);
        }
        if (!IgvAllowed(request.CalculateIgv, main, expense.IsImported ? new Conversion(conversion.MainAmount, expense.OriginalCurrency, null, null) : conversion))
            return BadRequest(new { message = "El IGV solo se calcula en gastos en soles.", code = "igv_not_allowed" });

        // Un gasto importado es historial: cambiarlo no mueve billetera ni tarjeta (la plata ya salió en el banco).
        // Para uno normal: se deshace el efecto anterior (como si el gasto no hubiera pasado) y se aplica el nuevo,
        // validando contra lo que corresponda ahora (línea de crédito disponible o saldo disponible).
        if (!expense.IsImported)
        {
            if (oldCard != null) oldCard.Balance = Math.Max(0, oldCard.Balance - expense.GrossAmount);
            else wallet.SpendableBalance += expense.GrossAmount;

            if (newCard != null)
            {
                var available = newCard.CreditLine - newCard.Balance;
                if (conversion.MainAmount > available)
                {
                    return BadRequest(new
                    {
                        message = $"Supera la línea de crédito disponible de la tarjeta. Intentas gastar {Currencies.Format(conversion.MainAmount, main)}, pero te quedan {Currencies.Format(available, main)}."
                    });
                }
                newCard.Balance += conversion.MainAmount;
                newCard.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                if (conversion.MainAmount > wallet.SpendableBalance)
                {
                    return BadRequest(new
                    {
                        message = $"Presupuesto insuficiente para actualizar el gasto. Te faltan {Currencies.Format(conversion.MainAmount - wallet.SpendableBalance, main)}."
                    });
                }
                wallet.SpendableBalance -= conversion.MainAmount;
            }
            wallet.UpdatedAt = DateTime.UtcNow;
            if (oldCard != null && oldCard != newCard) oldCard.UpdatedAt = DateTime.UtcNow;
        }

        expense.Description = request.Description;
        expense.GrossAmount = conversion.MainAmount;
        if (!expense.IsImported)
        {
            expense.OriginalCurrency = conversion.Currency;
            expense.OriginalAmount = conversion.OriginalAmount;
            expense.ExchangeRate = conversion.Rate;
        }
        expense.CalculateIgv = request.CalculateIgv;
        expense.IgvAmount = request.CalculateIgv
            ? Math.Round(conversion.MainAmount * 0.18m / 1.18m, 2)
            : 0m;
        expense.ExpenseDate = request.ExpenseDate;
        expense.CategoryId = request.CategoryId;
        expense.BankId = request.BankId;
        expense.CreditCardId = request.CreditCardId;

        await _context.SaveChangesAsync();
        var category = await _context.Categories.FindAsync(request.CategoryId);

        return Ok(new ExpenseResponse(
            expense.Id,
            expense.Description,
            expense.GrossAmount,
            expense.CalculateIgv,
            expense.IgvAmount,
            expense.ExpenseDate,
            expense.CategoryId,
            category?.Name ?? string.Empty,
            expense.SubscriptionId,
            expense.IsImported,
            expense.OriginalCurrency,
            expense.OriginalAmount,
            expense.ExchangeRate,
            expense.BankId,
            bankName,
            expense.CreditCardId,
            newCard?.Name
        ));
    }

    [HttpDelete("expenses/{id:guid}")]
    public async Task<IActionResult> DeleteExpense(Guid id)
    {
        var userId = GetUserId();
        var wallet = await GetOrCreateWalletAsync(userId);

        var expense = await _context.Expenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId);
        if (expense == null) return NotFound(new { message = "Gasto no encontrado." });

        // Al eliminar el gasto se reembolsa a donde salió: la billetera, o se reduce la deuda de la tarjeta.
        // Un gasto importado nunca los tocó, así que no se devuelve nada.
        if (!expense.IsImported)
        {
            if (expense.CreditCardId != null)
            {
                var card = await _context.CreditCards.FirstOrDefaultAsync(c => c.Id == expense.CreditCardId);
                if (card != null)
                {
                    card.Balance = Math.Max(0, card.Balance - expense.GrossAmount);
                    card.UpdatedAt = DateTime.UtcNow;
                }
            }
            else
            {
                wallet.SpendableBalance += expense.GrossAmount;
                wallet.UpdatedAt = DateTime.UtcNow;
            }
        }

        _context.Expenses.Remove(expense);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // --- SUSCRIPCIONES (gastos que se repiten cada mes) ---

    // Corre una acción del servicio y traduce sus errores de negocio a la respuesta HTTP que corresponde
    private async Task<IActionResult> RunSubscriptionAsync<T>(Func<Task<T>> action)
    {
        try
        {
            return Ok(await action());
        }
        catch (SubscriptionException ex)
        {
            return StatusCode(ex.StatusCode, new { message = ex.Message });
        }
    }

    [HttpGet("subscriptions")]
    public async Task<IActionResult> GetSubscriptions(CancellationToken ct) =>
        Ok(await _subscriptions.ListAsync(GetUserId(), ct));

    [HttpPost("subscriptions")]
    public Task<IActionResult> CreateSubscription([FromBody] CreateSubscriptionRequest request, CancellationToken ct) =>
        RunSubscriptionAsync(() => _subscriptions.CreateAsync(GetUserId(), request, ct));

    [HttpPut("subscriptions/{id:guid}")]
    public Task<IActionResult> UpdateSubscription(Guid id, [FromBody] UpdateSubscriptionRequest request, CancellationToken ct) =>
        RunSubscriptionAsync(() => _subscriptions.UpdateAsync(GetUserId(), id, request, ct));

    // Pausar o reanudar
    [HttpPut("subscriptions/{id:guid}/active")]
    public Task<IActionResult> SetSubscriptionActive(Guid id, [FromBody] SetSubscriptionActiveRequest request, CancellationToken ct) =>
        RunSubscriptionAsync(() => _subscriptions.SetActiveAsync(GetUserId(), id, request.IsActive, ct));

    // El usuario confirma un cobro y dice cuándo pagó (antes o después del vencimiento)
    [HttpPost("subscriptions/{id:guid}/confirm")]
    public Task<IActionResult> ConfirmSubscription(Guid id, [FromBody] ConfirmSubscriptionRequest request, CancellationToken ct) =>
        RunSubscriptionAsync(() => _subscriptions.ConfirmAsync(GetUserId(), id, request.DueDate, request.PaidDate, ct));

    // Salta un cobro sin registrar gasto
    [HttpPost("subscriptions/{id:guid}/skip")]
    public Task<IActionResult> SkipSubscription(Guid id, [FromBody] SkipSubscriptionRequest request, CancellationToken ct) =>
        RunSubscriptionAsync(() => _subscriptions.SkipAsync(GetUserId(), id, request.DueDate, ct));

    // Elimina la suscripción; los gastos que ya generó se conservan
    [HttpDelete("subscriptions/{id:guid}")]
    public async Task<IActionResult> DeleteSubscription(Guid id, CancellationToken ct)
    {
        try
        {
            await _subscriptions.DeleteAsync(GetUserId(), id, ct);
            return NoContent();
        }
        catch (SubscriptionException ex)
        {
            return StatusCode(ex.StatusCode, new { message = ex.Message });
        }
    }
}
