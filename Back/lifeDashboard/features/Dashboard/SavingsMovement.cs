using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Dashboard;

// Historial del saldo de ahorro: una fila por cada vez que cambia.
// Lo registra AppDbContext automáticamente al guardar, venga el cambio de un ingreso,
// un traspaso o un ajuste manual. Sirve para dibujar el ahorro acumulado mes a mes.
public class SavingsMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();

    // Cambio del ahorro: positivo suma, negativo resta
    public decimal Amount { get; set; }

    // Saldo de ahorro justo después del cambio
    public decimal BalanceAfter { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
