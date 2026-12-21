namespace lifeDashboard.features.Preferences;

// Lo que se puede elegir. Son claves, no valores: cada app sabe cómo dibujar su fondo, su tamaño de letra, su color y su fuente.
// La lista tiene que coincidir con la de front/frontend-web/src/Utils/Appearance.js (que es la que dibuja las opciones).
public static class PreferenceOptions
{
    // Los 6 fondos animados (el primero es el de siempre) y los 5 estáticos
    public static readonly string[] Backgrounds =
    [
        "aurora", "ocean", "sunset", "forest", "nebula", "lava",
        "graphite", "midnight", "plum", "pine", "ember",
    ];

    public static readonly string[] TextSizes = ["small", "normal", "large", "xlarge"];

    // Colores de texto predefinidos y claros: así siempre se leen sobre el fondo oscuro
    public static readonly string[] TextColors = ["white", "lilac", "sky", "mint", "cream", "rose"];

    public static readonly string[] FontFamilies = ["system", "inter", "nunito", "lora", "mono"];

    public static class Defaults
    {
        public const string Background = "aurora";
        public const string TextSize = "normal";
        public const string TextColor = "white";
        public const string FontFamily = "system";
        public const bool PerformanceMode = false;
    }
}
