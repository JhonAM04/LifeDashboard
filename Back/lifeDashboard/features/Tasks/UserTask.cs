using lifeDashboard.features.Auth;
namespace lifeDashboard.features.Tasks;

public enum TaskPriority
{
    Low,
    Medium,
    High
}

public class UserTask
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Title { get; set; }
    public string Description { get; set; } = string.Empty;
    public bool IsCompleted { get; set; } = false;
    public TaskPriority Priority { get; set; } = TaskPriority.Medium;
    public DateTime? DueDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAt { get; set; }

    // Relación con el usuario propietario
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}