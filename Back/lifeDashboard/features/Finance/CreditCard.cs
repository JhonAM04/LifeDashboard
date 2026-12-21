using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

// Una tarjeta de crédito del usuario. Agrupa sus gastos y compras a cuotas (igual que un Bank los agrupa en una cuenta),
// y además guarda los datos propios de una tarjeta: línea de crédito, día de cierre y día de pago. No mueve ningún saldo
// de la billetera: una tarjeta de crédito es deuda, no dinero disponible (igual razón por la que el import de Ripley
// nunca toca la billetera).
public class CreditCard
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public decimal CreditLine { get; set; }

    // Deuda actual de la tarjeta. Un gasto con esta tarjeta la aumenta (y no toca la billetera: la plata no salió de tu
    // bolsillo todavía); pagar la tarjeta la reduce (y ahí sí sale de la billetera). Nunca baja de cero.
    public decimal Balance { get; set; }

    // Día del mes en que cierra el período de facturación y día en que vence el pago (1-31). En los meses más cortos
    // caen en el último día, igual que el día de cobro de una suscripción (ver SubscriptionSchedule).
    public int ClosingDay { get; set; }
    public int DueDay { get; set; }

    // Moneda de la línea de crédito (código ISO). null = la moneda principal del usuario.
    public string? Currency { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    // Banco que la emite; opcional, es solo una etiqueta (como en Expense/Subscription)
    public Guid? BankId { get; set; }
    public Bank? Bank { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
