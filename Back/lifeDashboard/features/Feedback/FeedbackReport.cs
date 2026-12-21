using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Feedback;

// Un reporte de problema o sugerencia enviado por un usuario. Se guarda siempre, aunque el correo falle.
public class FeedbackReport
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User? User { get; set; }

    public string Name { get; set; } = string.Empty;
    public int? Age { get; set; }
    public string? Gender { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Platform { get; set; } = string.Empty;
    public string? AppVersion { get; set; }

    // false si el correo no salió (SMTP caído o sin configurar): el reporte sigue en la base de datos.
    public bool EmailSent { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
