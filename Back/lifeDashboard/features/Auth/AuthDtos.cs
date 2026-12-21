using System.ComponentModel.DataAnnotations;

namespace lifeDashboard.features.Auth;

public record RegisterRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    string Password, // el largo (6 a 100) lo valida PasswordRules con un mensaje claro
    [Required, StringLength(150)] string FullName,
    // País (nombre) y moneda principal (código ISO 4217) que elige al registrarse; sin moneda, soles
    [StringLength(100)] string? Country = null,
    [StringLength(3)] string? Currency = null);
public record LoginRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    string Password); // el largo (6 a 100) lo valida PasswordRules con un mensaje claro
public record AuthResponse(string Token, string Email, string FullName, string RefreshToken, DateTime ExpiresAt);
public record RefreshRequest([Required] string RefreshToken);
public record SendCodeRequest([Required, EmailAddress, StringLength(254)] string Email);
public record VerifyCodeRequest(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, RegularExpression(@"^[0-9]{6}$")] string Code);
public record VerificationRequiredResponse(
    string Message, string Email, bool RequiresEmailVerification, DateTime ExpiresAt, int ResendAfterSeconds);

