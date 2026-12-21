using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

// Un banco (o "Efectivo", o lo que el usuario quiera) con el que se gasta o al que llega un ingreso. Lo crea cada usuario,
// como las categorías. Es solo una etiqueta para saber desde dónde se gasta y adónde llega el dinero: no cambia ningún saldo.
// Si se borrara, los gastos e ingresos que lo usaban se conservan y quedan "sin banco".
public class Bank
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
