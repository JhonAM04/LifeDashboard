using System.Security.Claims;
using lifeDashboard.data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Preferences;

// Preferencias de apariencia de la cuenta: la web y el móvil leen y guardan lo mismo.
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class PreferencesController : ControllerBase
{
    private readonly AppDbContext _context;

    public PreferencesController(AppDbContext context) => _context = context;

    private Guid GetUserId() => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static PreferencesResponse ToResponse(UserPreferences p) =>
        new(p.Background, p.TextSize, p.TextColor, p.FontFamily, p.PerformanceMode);

    private static PreferencesResponse DefaultResponse() => ToResponse(new UserPreferences());

    // Sin fila guardada se devuelven los valores por defecto (no hace falta crearla solo por leer)
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var saved = await _context.UserPreferences.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == GetUserId());
        return Ok(saved == null ? DefaultResponse() : ToResponse(saved));
    }

    [HttpPut]
    public async Task<IActionResult> Update([FromBody] UpdatePreferencesRequest request)
    {
        var background = request.Background ?? "";
        var textSize = request.TextSize ?? "";
        var textColor = request.TextColor ?? "";
        var fontFamily = request.FontFamily ?? "";

        if (!PreferenceOptions.Backgrounds.Contains(background)) return BadRequest(new { message = "Elige un fondo de la lista." });
        if (!PreferenceOptions.TextSizes.Contains(textSize)) return BadRequest(new { message = "Elige un tamaño de letra de la lista." });
        if (!PreferenceOptions.TextColors.Contains(textColor)) return BadRequest(new { message = "Elige un color de letra de la lista." });
        if (!PreferenceOptions.FontFamilies.Contains(fontFamily)) return BadRequest(new { message = "Elige un estilo de letra de la lista." });

        var userId = GetUserId();
        if (!await _context.Users.AnyAsync(u => u.Id == userId)) return NotFound(new { message = "Usuario no encontrado." });

        // Dos guardados seguidos de un usuario sin fila (web y móvil a la vez) chocan en la clave: el segundo reintenta como actualización
        for (var attempt = 0; ; attempt++)
        {
            var saved = await _context.UserPreferences.FirstOrDefaultAsync(p => p.UserId == userId);
            var isNew = saved == null;
            saved ??= new UserPreferences { UserId = userId };

            saved.Background = background;
            saved.TextSize = textSize;
            saved.TextColor = textColor;
            saved.FontFamily = fontFamily;
            saved.PerformanceMode = request.PerformanceMode;
            saved.UpdatedAt = DateTime.UtcNow;
            if (isNew) _context.UserPreferences.Add(saved);

            try
            {
                await _context.SaveChangesAsync();
                return Ok(ToResponse(saved));
            }
            catch (DbUpdateException) when (isNew && attempt == 0)
            {
                _context.ChangeTracker.Clear();
            }
        }
    }
}
