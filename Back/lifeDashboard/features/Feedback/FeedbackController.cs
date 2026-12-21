using System.Security.Claims;
using lifeDashboard.data;
using lifeDashboard.services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Feedback;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class FeedbackController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IEmailService _email;
    private readonly ILogger<FeedbackController> _logger;

    public FeedbackController(AppDbContext context, IEmailService email, ILogger<FeedbackController> logger)
    {
        _context = context;
        _email = email;
        _logger = logger;
    }

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    public async Task<IActionResult> Send([FromBody] SendFeedbackRequest request)
    {
        var name = (request.Name ?? "").Trim();
        var subject = request.Subject ?? "";
        var message = (request.Message ?? "").Trim();
        var gender = string.IsNullOrWhiteSpace(request.Gender) ? null : request.Gender;
        var platform = (request.Platform ?? "").ToLowerInvariant();
        var appVersion = string.IsNullOrWhiteSpace(request.AppVersion) ? null : request.AppVersion.Trim();

        if (name.Length == 0) return BadRequest(new { message = "Escribe tu nombre." });
        if (name.Length > FeedbackOptions.NameMaxLength)
            return BadRequest(new { message = $"El nombre no puede pasar de {FeedbackOptions.NameMaxLength} caracteres." });
        if (request.Age is < FeedbackOptions.MinAge or > FeedbackOptions.MaxAge)
            return BadRequest(new { message = $"La edad debe estar entre {FeedbackOptions.MinAge} y {FeedbackOptions.MaxAge}." });
        if (gender != null && !FeedbackOptions.Genders.ContainsKey(gender))
            return BadRequest(new { message = "Elige un género de la lista." });
        if (!FeedbackOptions.Subjects.TryGetValue(subject, out var subjectLabel))
            return BadRequest(new { message = "Elige un asunto de la lista." });
        if (message.Length < FeedbackOptions.MessageMinLength)
            return BadRequest(new { message = $"Cuéntanos un poco más: escribe al menos {FeedbackOptions.MessageMinLength} caracteres." });
        if (message.Length > FeedbackOptions.MessageMaxLength)
            return BadRequest(new { message = $"El detalle no puede pasar de {FeedbackOptions.MessageMaxLength} caracteres." });
        if (!FeedbackOptions.Platforms.Contains(platform)) platform = "desconocida";
        if (appVersion is { Length: > FeedbackOptions.AppVersionMaxLength }) appVersion = appVersion[..FeedbackOptions.AppVersionMaxLength];

        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        // Tope de envíos por usuario para que nadie llene la bandeja de correo.
        var since = DateTime.UtcNow - FeedbackOptions.Window;
        var recent = await _context.FeedbackReports.CountAsync(r => r.UserId == userId && r.CreatedAt >= since);
        if (recent >= FeedbackOptions.MaxReportsPerWindow)
        {
            Response.Headers.RetryAfter = ((int)FeedbackOptions.Window.TotalSeconds).ToString();
            return StatusCode(StatusCodes.Status429TooManyRequests,
                new { message = "Enviaste varios reportes seguidos. Inténtalo de nuevo en un rato." });
        }

        var report = new FeedbackReport
        {
            UserId = userId,
            Name = name,
            Age = request.Age,
            Gender = gender,
            Subject = subject,
            Message = message,
            Platform = platform,
            AppVersion = appVersion,
        };
        _context.FeedbackReports.Add(report);
        await _context.SaveChangesAsync();

        // El reporte ya está guardado: si el correo falla no se le pide al usuario que reintente (se duplicaría).
        try
        {
            await _email.SendFeedbackAsync(new FeedbackEmail(
                name, user.Email, request.Age,
                gender == null ? null : FeedbackOptions.Genders[gender],
                subjectLabel, message, platform, appVersion, report.CreatedAt));
            report.EmailSent = true;
            await _context.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "No se pudo enviar por correo el reporte {ReportId}; quedó guardado en la base de datos.", report.Id);
        }

        return Ok(new { message = "¡Gracias! Recibimos tu reporte." });
    }
}
