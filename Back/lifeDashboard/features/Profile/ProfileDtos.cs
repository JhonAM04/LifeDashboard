namespace lifeDashboard.features.Profile;

public record UserProfileResponse(
    Guid Id,
    string Email,
    string FullName,
    string? AvatarUrl,
    DateTime? BirthDate,
    int? Age, // Se calcula dinámicamente en el backend
    string? Country,
    string? City,
    DateTime CreatedAt,
    // Moneda principal (código ISO 4217)
    string Currency = "PEN"
);

public record UpdateProfileRequest(
    string FullName,
    DateTime? BirthDate,
    string? Country,
    string? City
);

// Primer paso del cambio de contraseña: comprobar la actual sin cambiar nada
public record VerifyPasswordRequest(string Password);

public record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword
);