namespace lifeDashboard.features.Feedback;

// Valores permitidos del formulario. Las claves son el contrato con la web y el móvil (Utils/Feedback.js).
public static class FeedbackOptions
{
    public const int NameMaxLength = 80;
    public const int MessageMinLength = 10;
    public const int MessageMaxLength = 2000;
    public const int MinAge = 5;
    public const int MaxAge = 120;
    public const int AppVersionMaxLength = 20;

    // Envíos permitidos por usuario en la ventana (se cuentan en la base de datos, así sobreviven a un reinicio).
    public const int MaxReportsPerWindow = 5;
    public static readonly TimeSpan Window = TimeSpan.FromHours(1);

    public static readonly IReadOnlyDictionary<string, string> Subjects = new Dictionary<string, string>
    {
        ["finance-problem"] = "Problemas en el módulo de finanzas",
        ["tasks-problem"] = "Problemas en el módulo de tareas",
        ["calendar-problem"] = "Problemas en el calendario",
        ["account-problem"] = "Problemas con mi cuenta o perfil",
        ["request"] = "Solicitudes",
        ["improvement"] = "Mejoras para la app",
        ["support"] = "Asistencia técnica",
        ["other"] = "Otro",
    };

    public static readonly IReadOnlyDictionary<string, string> Genders = new Dictionary<string, string>
    {
        ["female"] = "Femenino",
        ["male"] = "Masculino",
        ["other"] = "Otro",
        ["prefer-not"] = "Prefiero no decirlo",
    };

    public static readonly string[] Platforms = ["web", "android", "ios"];
}
