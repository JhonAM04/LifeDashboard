using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using lifeDashboard.data;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace lifeDashboard.features.Auth;

// Emite y renueva las credenciales de sesión: un JWT corto y un refresh token que rota con cada uso.
// Ajustes opcionales en JwtSettings: AccessTokenMinutes (480 = 8 h) y RefreshTokenDays (30).
public class TokenService
{
    // Un refresh token ya rotado que reaparece dentro de este margen se toma como una carrera legítima
    // (dos pestañas renovando a la vez). Pasado el margen se considera robado.
    private const int ReuseGraceSeconds = 10;

    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public TokenService(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    private IConfigurationSection JwtSettings => _configuration.GetSection("JwtSettings");

    private static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private (string Token, DateTime ExpiresAt) CreateAccessToken(User user, DateTime now)
    {
        var settings = JwtSettings;
        var expiresAt = now.AddMinutes(settings.GetValue("AccessTokenMinutes", 480));

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim("FullName", user.FullName),
            // La moneda principal viaja en el token: la web y el móvil la leen al abrir, antes de pedir nada, para mostrar los montos
            new Claim("Currency", user.Currency)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings["Secret"]!));
        var jwt = new JwtSecurityToken(
            issuer: settings["Issuer"] ?? "LifeDashboardApi",
            audience: settings["Audience"] ?? "LifeDashboardClients",
            claims: claims,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        );

        return (new JwtSecurityTokenHandler().WriteToken(jwt), expiresAt);
    }

    // Emite un par nuevo (JWT + refresh token). `replacing` es el refresh token que se está rotando.
    public async Task<AuthResponse> IssueAsync(User user, RefreshToken? replacing = null)
    {
        if (!user.IsEmailVerified)
            throw new InvalidOperationException("El correo debe verificarse antes de emitir una sesión.");
        var now = DateTime.UtcNow;

        // Los refresh tokens vencidos de este usuario ya no sirven para nada
        var expired = await _context.RefreshTokens
            .Where(t => t.UserId == user.Id && t.ExpiresAt < now)
            .ToListAsync();
        _context.RefreshTokens.RemoveRange(expired);

        var plainToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        var refreshToken = new RefreshToken
        {
            UserId = user.Id,
            TokenHash = Hash(plainToken),
            ExpiresAt = now.AddDays(JwtSettings.GetValue("RefreshTokenDays", 30))
        };
        _context.RefreshTokens.Add(refreshToken);

        if (replacing != null)
        {
            replacing.RevokedAt ??= now;
            replacing.ReplacedByHash = refreshToken.TokenHash;
        }

        await _context.SaveChangesAsync();

        var (accessToken, expiresAt) = CreateAccessToken(user, now);
        return new AuthResponse(accessToken, user.Email, user.FullName, plainToken, expiresAt);
    }

    // Cambia un refresh token válido por un par nuevo. Devuelve null si no sirve (desconocido, vencido o revocado).
    public async Task<AuthResponse?> RotateAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken)) return null;

        var hash = Hash(refreshToken);
        var stored = await _context.RefreshTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash);
        if (stored == null || !stored.User.IsEmailVerified) return null;

        var now = DateTime.UtcNow;

        if (stored.RevokedAt != null)
        {
            var rotatedJustNow = stored.ReplacedByHash != null && stored.RevokedAt >= now.AddSeconds(-ReuseGraceSeconds);
            if (!rotatedJustNow)
            {
                // Reutilizar un token ya rotado indica que alguien más lo copió: se cierran todas las sesiones
                if (stored.ReplacedByHash != null) await RevokeAllAsync(stored.UserId);
                return null;
            }
        }

        if (stored.ExpiresAt <= now) return null;

        return await IssueAsync(stored.User, stored);
    }

    // Cierra una sesión (cerrar sesión): el refresh token deja de servir
    public async Task RevokeAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken)) return;

        var hash = Hash(refreshToken);
        var stored = await _context.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash);
        if (stored == null || stored.RevokedAt != null) return;

        stored.RevokedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    // Cierra todas las sesiones del usuario (cambio de contraseña, token robado)
    public Task RevokeAllAsync(Guid userId) =>
        _context.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, DateTime.UtcNow));
}
