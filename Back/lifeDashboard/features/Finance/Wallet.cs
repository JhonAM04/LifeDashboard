using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

public class Wallet
{
    public Guid Id { get; set; } = Guid.NewGuid();
    
    // Saldo disponible para gastos del día a día
    public decimal SpendableBalance { get; set; } = 0m;
    
    // Saldo reservado intocable
    public decimal SavingsBalance { get; set; } = 0m;
    
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}