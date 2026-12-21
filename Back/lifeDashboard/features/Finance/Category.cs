using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Finance;

public class Category
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public bool IsDefault { get; set; } = false;
    
    public Guid? UserId { get; set; }
    public User? User { get; set; }
}