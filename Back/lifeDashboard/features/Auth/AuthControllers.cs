using System.Security.Cryptography;
using System.Text;
using lifeDashboard.data;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Money;
using lifeDashboard.services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Auth;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private const int ResendSeconds = 60;
    private const int MaxAttempts = 5;
    private readonly AppDbContext _context;
    private readonly TokenService _tokens;
    private readonly IEmailService _emailService;
    private readonly EmailRateLimiter _limiter;
    private readonly ILogger<AuthController> _logger;

    public AuthController(AppDbContext context, TokenService tokens, IEmailService emailService,
        EmailRateLimiter limiter, ILogger<AuthController> logger)
    {
        _context = context;
        _tokens = tokens;
        _emailService = emailService;
        _limiter = limiter;
        _logger = logger;
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
    private static string HashCode(string email, string code) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{email}:{code}")));

    // Serializa las operaciones por correo entre todas las instancias de PostgreSQL.
    // El bloqueo se libera al terminar la transacción y el parámetro no se concatena al SQL.
    private Task LockEmailAsync(string email) =>
        _context.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({email}))");

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var passwordError = PasswordRules.Validate(request.Password);
        if (passwordError != null) return BadRequest(new { message = passwordError });
        var currency = string.IsNullOrWhiteSpace(request.Currency) ? Currencies.Default : Currencies.Normalize(request.Currency);
        if (!Currencies.IsValid(currency)) return BadRequest(new { message = "La moneda elegida no existe." });
        var country = string.IsNullOrWhiteSpace(request.Country) ? null : request.Country.Trim();
        var email = NormalizeEmail(request.Email);
        await using var transaction = await _context.Database.BeginTransactionAsync();
        await LockEmailAsync(email);
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.Trim().ToLower() == email);
        if (user?.IsEmailVerified == true)
            return BadRequest(new { message = "El correo electrónico ya está registrado." });
        // Permitir retomar el registro sin sustituir las credenciales de otro usuario.
        if (user != null && !Passwords.Verify(request.Password, user.PasswordHash))
            return BadRequest(new { message = "Ya existe un registro pendiente para este correo. Usa la contraseña original." });
        if (user == null)
        {
            user = new User
            {
                Email = email,
                PasswordHash = Passwords.Hash(request.Password),
                FullName = request.FullName.Trim(),
                Country = country,
                Currency = currency,
                IsEmailVerified = false
            };
            _context.Users.Add(user);
        }
        else
        {
            // Retoma un registro sin verificar: vale lo que eligió esta vez (aún no tiene movimientos)
            user.Currency = currency;
            if (country != null) user.Country = country;
        }
        var result = await SendVerificationAsync(email);
        if (result is OkObjectResult) await transaction.CommitAsync();
        return result;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var passwordError = PasswordRules.Validate(request.Password);
        if (passwordError != null) return BadRequest(new { message = passwordError });

        var email = NormalizeEmail(request.Email);
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.Trim().ToLower() == email);
        if (user == null || !Passwords.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Credenciales incorrectas." });
        if (!user.IsEmailVerified)
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "Verifica tu correo antes de iniciar sesión.", email, requiresEmailVerification = true });
        return Ok(await _tokens.IssueAsync(user));
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh([FromBody] RefreshRequest request)
    {
        var session = await _tokens.RotateAsync(request.RefreshToken);
        return session == null
            ? Unauthorized(new { message = "La sesión expiró. Inicia sesión de nuevo." })
            : Ok(session);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout([FromBody] RefreshRequest request)
    {
        await _tokens.RevokeAsync(request.RefreshToken);
        return NoContent();
    }

    [HttpPost("send-code")]
    public async Task<IActionResult> SendCode([FromBody] SendCodeRequest request)
    {
        var email = NormalizeEmail(request.Email);
        await using var transaction = await _context.Database.BeginTransactionAsync();
        await LockEmailAsync(email);
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.Trim().ToLower() == email);
        if (user == null || user.IsEmailVerified)
            return BadRequest(new { message = "No hay un registro pendiente de verificación para este correo." });
        var result = await SendVerificationAsync(email);
        if (result is OkObjectResult) await transaction.CommitAsync();
        return result;
    }

    private static string DescribeWait(int seconds)
    {
        if (seconds < 60) return seconds == 1 ? "1 segundo" : $"{seconds} segundos";
        var minutes = (int)Math.Ceiling(seconds / 60.0);
        return minutes == 1 ? "1 minuto" : $"{minutes} minutos";
    }

    // Si falla SMTP, la transacción revierte el registro y conserva el código anterior.
    private async Task<IActionResult> SendVerificationAsync(string email)
    {
        var now = DateTime.UtcNow;
        var previous = await _context.EmailVerificationCodes.Where(v => v.Email == email).ToListAsync();
        var latest = previous.OrderByDescending(v => v.CreatedAt).FirstOrDefault();
        if (latest != null && latest.CreatedAt.AddSeconds(ResendSeconds) > now)
        {
            var retryAfter = (int)Math.Ceiling((latest.CreatedAt.AddSeconds(ResendSeconds) - now).TotalSeconds);
            Response.Headers["Retry-After"] = retryAfter.ToString();
            return StatusCode(StatusCodes.Status429TooManyRequests,
                new { message = "Espera antes de solicitar otro código.", resendAfterSeconds = retryAfter });
        }
        // Tope por IP: se reserva el cupo antes de enviar y se devuelve si el correo no sale.
        // Responde sin resendAfterSeconds para que el cliente no lo confunda con la espera entre reenvíos.
        var reservation = _limiter.TryReserve(HttpContext.Connection.RemoteIpAddress, out var wait);
        if (reservation == null)
        {
            var seconds = Math.Max(1, (int)Math.Ceiling(wait.TotalSeconds));
            Response.Headers["Retry-After"] = seconds.ToString();
            return StatusCode(StatusCodes.Status429TooManyRequests, new
            {
                message = $"Se enviaron demasiados códigos desde esta red. Inténtalo de nuevo en {DescribeWait(seconds)}.",
                retryAfterSeconds = seconds
            });
        }
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        var verification = new EmailVerificationCode
        {
            Email = email, CodeHash = HashCode(email, code),
            CreatedAt = now, ExpiresAt = now.AddMinutes(VerificationPolicy.CodeLifetimeMinutes)
        };
        _context.EmailVerificationCodes.RemoveRange(previous);
        _context.EmailVerificationCodes.Add(verification);
        try
        {
            await _context.SaveChangesAsync();
        }
        catch
        {
            _limiter.Cancel(reservation);
            throw;
        }
        try
        {
            await _emailService.SendVerificationCodeAsync(email, code);
        }
        catch (Exception ex)
        {
            _limiter.Cancel(reservation);
            _logger.LogError("No se pudo enviar el correo de verificación. Tipo de error: {ErrorType}", ex.GetType().Name);
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new { message = "No se pudo enviar el correo de verificación. Inténtalo nuevamente." });
        }
        return Ok(new VerificationRequiredResponse("Código enviado al correo.", email, true,
            verification.ExpiresAt, ResendSeconds));
    }

    [HttpPost("verify-code")]
    public async Task<IActionResult> VerifyCode([FromBody] VerifyCodeRequest request)
    {
        var email = NormalizeEmail(request.Email);
        await using var transaction = await _context.Database.BeginTransactionAsync();
        await LockEmailAsync(email);
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.Trim().ToLower() == email);
        var record = await _context.EmailVerificationCodes.Where(v => v.Email == email)
            .OrderByDescending(v => v.CreatedAt).FirstOrDefaultAsync();
        if (user == null || user.IsEmailVerified || record == null || record.IsUsed ||
            record.FailedAttempts >= MaxAttempts)
            return BadRequest(new { message = "El código es inválido o ha expirado. Solicita uno nuevo." });
        // Vencido: ni siquiera se compara, aunque los dígitos sean los correctos.
        if (record.ExpiresAt <= DateTime.UtcNow)
            return BadRequest(new { message = "El código expiró. Solicita uno nuevo." });
        if (!CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(record.CodeHash), Encoding.UTF8.GetBytes(HashCode(email, request.Code))))
        {
            record.FailedAttempts++;
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return BadRequest(new { message = "El código es incorrecto.", attemptsRemaining = MaxAttempts - record.FailedAttempts });
        }
        // El código se consume: se elimina al verificar y no puede volver a usarse.
        _context.EmailVerificationCodes.RemoveRange(
            await _context.EmailVerificationCodes.Where(v => v.Email == email).ToListAsync());
        user.IsEmailVerified = true;
        // "Efectivo" queda listo desde el primer momento: así se puede marcar un gasto como pagado en efectivo sin tener
        // que crear el banco a mano (el usuario lo puede borrar o renombrar como cualquier otro).
        _context.Banks.Add(new Bank { Name = "Efectivo", UserId = user.Id });
        // Confirmación, consumo del código y creación de sesión se guardan juntos.
        var session = await _tokens.IssueAsync(user);
        await transaction.CommitAsync();
        return Ok(session);
    }
}
