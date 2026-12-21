namespace lifeDashboard.features.Auth;
public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Email { get; set; }
    public bool IsEmailVerified { get; set; }
    // NUNCA guardamos la contraseña en texto plano, solo el hash
    public required string PasswordHash { get; set; }
    public string FullName { get; set; } = string.Empty;
    public DateTime? BirthDate { get; set; }
    public string? Country { get; set; }
    public string? City { get; set; }
    // Moneda principal (código ISO 4217): en ella están la billetera, los gráficos y todos los montos guardados. Se elige al
    // registrarse y solo se puede cambiar mientras la cuenta no tenga movimientos. Las cuentas anteriores a las monedas son en soles.
    public string Currency { get; set; } = "PEN";
    public string? AvatarUrl { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
