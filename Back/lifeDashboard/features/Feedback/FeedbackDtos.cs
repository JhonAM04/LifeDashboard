namespace lifeDashboard.features.Feedback;

public record SendFeedbackRequest(
    string? Name,
    int? Age,
    string? Gender,
    string? Subject,
    string? Message,
    string? Platform,
    string? AppVersion
);
