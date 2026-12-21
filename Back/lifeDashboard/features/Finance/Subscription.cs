using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

// Un gasto que se repite cada mes el mismo día (Netflix, gimnasio, alquiler...).
// Cada vez que llega la fecha de cobro se registra un gasto normal (Expense) enlazado a esta suscripción.
//
// Si TotalInstallments tiene valor es una compra a cuotas: lo mismo, pero termina al pagar la última cuota
// (GrossAmount es lo que vale cada cuota).
public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Description { get; set; }
    // Lo que vale cada cobro (o cada cuota), en la moneda de la suscripción (Currency)
    public decimal GrossAmount { get; set; }
    public bool CalculateIgv { get; set; } = false;

    // Moneda de la suscripción (código ISO). null = la moneda principal del usuario. Si es otra, cada cobro se convierte con el tipo
    // de cambio del día en que se cobra, y el gasto que genera guarda el monto original y el cambio. Principal y la deuda de una
    // compra a cuotas también están en esta moneda.
    public string? Currency { get; set; }

    // Día del mes en que se cobra (1-31). En los meses más cortos se cobra el último día.
    public int DayOfMonth { get; set; }

    // true: al llegar la fecha se registra el gasto y se descuenta solo. false: el usuario lo confirma a mano.
    public bool AutoCharge { get; set; }

    // Pausada: no se cobra ni pide confirmación
    public bool IsActive { get; set; } = true;

    // Fecha (medianoche UTC, como el resto de fechas de calendario) del próximo cobro que aún no se registra.
    // Si es hoy o anterior, el cobro está pendiente.
    public DateTime NextDueDate { get; set; }

    // Compra a cuotas (null = suscripción sin fin). InstallmentsDone cuenta las cuotas ya pagadas u omitidas por el plan;
    // al llegar a TotalInstallments el plan queda terminado (IsActive = false). Principal es el precio al contado, si se conoce:
    // con él se calcula cuánto se paga de interés.
    public int? TotalInstallments { get; set; }
    public int InstallmentsDone { get; set; }
    public decimal? Principal { get; set; }

    // Banco con el que se paga; cada cobro lo copia a su gasto. null = sin banco.
    public Guid? BankId { get; set; }
    public Bank? Bank { get; set; }

    // Tarjeta de crédito con la que se paga (una compra a cuotas con tarjeta); cada cobro lo copia a su gasto. null = no
    // es con tarjeta de crédito.
    public Guid? CreditCardId { get; set; }
    public CreditCard? CreditCard { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public Guid CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
