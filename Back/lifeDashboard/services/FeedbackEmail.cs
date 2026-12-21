namespace lifeDashboard.services;

// Lo que lleva el correo de un reporte de problema o mejora (el usuario ya viene validado por el controlador).
public record FeedbackEmail(
    string Name,
    string UserEmail,
    int? Age,
    string? Gender,
    string Subject,
    string Message,
    string Platform,
    string? AppVersion,
    DateTime CreatedAtUtc
);
