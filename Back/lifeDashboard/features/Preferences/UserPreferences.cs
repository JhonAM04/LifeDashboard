using lifeDashboard.features.Auth;

namespace lifeDashboard.features.Preferences;

// Cómo quiere ver la app un usuario (fondo, tamaño, color y estilo de letra, modo rendimiento). Se guarda en su cuenta para que sea
// la misma en la web y en el móvil. Una fila por usuario, que se crea la primera vez que cambia algo: sin fila rigen los valores
// por defecto (PreferenceOptions.Defaults). Es la tabla donde irán también las demás preferencias de la cuenta.
public class UserPreferences
{
    // La clave es el propio usuario: una sola fila de preferencias por cuenta
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public string Background { get; set; } = PreferenceOptions.Defaults.Background;
    public string TextSize { get; set; } = PreferenceOptions.Defaults.TextSize;
    public string TextColor { get; set; } = PreferenceOptions.Defaults.TextColor;
    public string FontFamily { get; set; } = PreferenceOptions.Defaults.FontFamily;
    // Fondo sin movimiento y sin desenfoque de las superficies de vidrio, para equipos lentos o para ahorrar batería
    public bool PerformanceMode { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
