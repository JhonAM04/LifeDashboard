using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

public class Expense
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Description { get; set; } = string.Empty;
    public decimal GrossAmount { get; set; }
    public bool CalculateIgv { get; set; } = false;
    public decimal IgvAmount { get; set; } = 0m;
    public DateTime ExpenseDate { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Si el gasto viene de una suscripción: cuál y de qué fecha de cobro es (impide registrar dos veces el mismo cobro)
    public Guid? SubscriptionId { get; set; }
    public DateTime? SubscriptionDueDate { get; set; }

    // Banco con el que se hizo el gasto; null = sin banco. Es solo una etiqueta: no mueve ningún saldo.
    public Guid? BankId { get; set; }
    public Bank? Bank { get; set; }

    // Tarjeta de crédito con la que se hizo el gasto (compra sin cuotas); null = no fue con tarjeta de crédito, o fue
    // una cuota (en ese caso la tarjeta está en la Subscription que generó este gasto, no aquí).
    public Guid? CreditCardId { get; set; }
    public CreditCard? CreditCard { get; set; }

    // Gasto cargado desde un estado de cuenta del banco: es historial, no mueve el saldo de la billetera (el dinero ya
    // salió en el banco). ImportKey es la huella del movimiento y evita importarlo dos veces.
    public bool IsImported { get; set; }
    public string? ImportKey { get; set; }

    // Si fue una compra en otra moneda: el banco ya la convirtió a soles (GrossAmount) y aquí queda el monto original
    // (ej. USD 0.99) y el tipo de cambio que usó (3.8760).
    public string? OriginalCurrency { get; set; }
    public decimal? OriginalAmount { get; set; }
    public decimal? ExchangeRate { get; set; }

    public Guid CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}