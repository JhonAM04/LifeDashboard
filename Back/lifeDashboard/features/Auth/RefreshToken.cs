namespace lifeDashboard.features.Auth;

// Credencial de larga duración para renovar el JWT sin volver a pedir la contraseña.
// En la base solo se guarda su hash: el valor real únicamente lo conoce el cliente.
public class RefreshToken
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string TokenHash { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Se llena al usarlo (rotación), al cerrar sesión o cuando se revocan todas las sesiones
    public DateTime? RevokedAt { get; set; }

    // Hash del token que lo reemplazó. Distingue "ya rotado" de "cerrado a propósito".
    public string? ReplacedByHash { get; set; }

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
}
