using System.Security.Claims;
using lifeDashboard.data;
using lifeDashboard.features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;


namespace lifeDashboard.features.Profile;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ProfileController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TokenService _tokens;

    public ProfileController(AppDbContext context, TokenService tokens)
    {
        _context = context;
        _tokens = tokens;
    }

    private Guid GetUserId()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Guid.Parse(userIdClaim!);
    }

    // Método auxiliar para calcular la edad exacta en base a la fecha de nacimiento
    private static int? CalculateAge(DateTime? birthDate)
    {
        if (!birthDate.HasValue) return null;

        var today = DateTime.UtcNow;
        var age = today.Year - birthDate.Value.Year;
        if (birthDate.Value.Date > today.AddYears(-age)) age--;
        
        return age;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);

        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        return Ok(new UserProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.AvatarUrl,
            user.BirthDate,
            CalculateAge(user.BirthDate),
            user.Country,
            user.City,
            user.CreatedAt,
            user.Currency
        ));
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.FullName))
            return BadRequest(new { message = "El nombre no puede estar vacío." });

        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);

        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        user.FullName = request.FullName;
        user.BirthDate = request.BirthDate.HasValue 
            ? DateTime.SpecifyKind(request.BirthDate.Value, DateTimeKind.Utc) 
            : null;
        user.Country = request.Country;
        user.City = request.City;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new UserProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.AvatarUrl,
            user.BirthDate,
            CalculateAge(user.BirthDate),
            user.Country,
            user.City,
            user.CreatedAt,
            user.Currency
        ));
    }

    // Solo comprueba la contraseña actual; no modifica nada
    [HttpPost("verify-password")]
    public async Task<IActionResult> VerifyPassword([FromBody] VerifyPasswordRequest request)
    {
        var user = await _context.Users.FindAsync(GetUserId());
        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        if (!Passwords.Verify(request.Password, user.PasswordHash))
        {
            return BadRequest(new { message = "La contraseña actual es incorrecta." });
        }

        return Ok(new { valid = true });
    }

    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        // La única regla de contraseña: entre 6 y 100 caracteres (la misma del registro y el login)
        var passwordError = PasswordRules.Validate(request.NewPassword);
        if (passwordError != null) return BadRequest(new { message = passwordError });

        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);

        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        // 1. Verificar si la contraseña actual proporcionada coincide
        bool isCurrentPasswordValid = Passwords.Verify(request.CurrentPassword, user.PasswordHash);
        if (!isCurrentPasswordValid)
        {
            return BadRequest(new { message = "La contraseña actual es incorrecta." });
        }

        // 2. Encriptar la nueva contraseña e implemetar el cambio
        user.PasswordHash = Passwords.Hash(request.NewPassword);
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // 3. Cerrar todas las demás sesiones (un refresh token robado no debe sobrevivir al cambio de contraseña)
        //    y dar a este dispositivo credenciales nuevas para que no tenga que volver a iniciar sesión
        await _tokens.RevokeAllAsync(userId);
        var session = await _tokens.IssueAsync(user);

        return Ok(new
        {
            message = "Contraseña actualizada exitosamente.",
            token = session.Token,
            refreshToken = session.RefreshToken,
            expiresAt = session.ExpiresAt
        });
    }

    [HttpPost("upload-avatar")]
    public async Task<IActionResult> UploadAvatar(IFormFile file)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { message = "Por favor selecciona un archivo de imagen válido." });
        }

        // Validar extensiones permitidas
        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!allowedExtensions.Contains(extension))
        {
            return BadRequest(new { message = "Formato no permitido. Usa imágenes JPG, PNG o WEBP." });
        }

        // Crear la carpeta wwwroot/uploads/avatars si no existe
        var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "avatars");
        if (!Directory.Exists(uploadsFolder))
        {
            Directory.CreateDirectory(uploadsFolder);
        }

        var userId = GetUserId();
        var user = await _context.Users.FindAsync(userId);
        if (user == null) return NotFound(new { message = "Usuario no encontrado." });

        // Generar un nombre único para evitar sobreescrituras
        var fileName = $"{userId}_{Guid.NewGuid()}{extension}";
        var filePath = Path.Combine(uploadsFolder, fileName);

        // Guardar la imagen físicamente en el servidor
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Guardar la URL relativa en la base de datos
        user.AvatarUrl = $"/uploads/avatars/{fileName}";
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new { avatarUrl = user.AvatarUrl });
    }
}