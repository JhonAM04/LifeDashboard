namespace lifeDashboard.features.Tasks;

public record CreateTaskRequest(
    string Title,
    string Description,
    TaskPriority Priority,
    DateTime? DueDate
);

public record UpdateTaskRequest(
    string Title,
    string Description,
    bool IsCompleted,
    TaskPriority Priority,
    DateTime? DueDate
);

public record TaskResponse(
    Guid Id,
    string Title,
    string Description,
    bool IsCompleted,
    TaskPriority Priority,
    DateTime? DueDate,
    DateTime CreatedAt,
    DateTime? CompletedAt
);