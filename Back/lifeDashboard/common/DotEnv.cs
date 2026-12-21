namespace lifeDashboard.common;

// Carga un archivo .env (una línea CLAVE=valor por variable) como variables de entorno del proceso, igual que hace Docker con
// --env-file: el valor es literal (sin comillas) y las líneas que empiezan con # son comentarios.
// ASP.NET Core ya lee las variables de entorno por encima de appsettings.json (Smtp__Password sustituye a Smtp:Password),
// así que esto solo sirve para que el desarrollo local use el mismo .env que el contenedor.
public static class DotEnv
{
    public static void Load(string path)
    {
        if (!File.Exists(path)) return;

        foreach (var raw in File.ReadLines(path))
        {
            var line = raw.TrimStart();
            if (line.Length == 0 || line[0] == '#') continue;

            var separator = line.IndexOf('=');
            if (separator <= 0) continue;

            // Una variable que ya esté definida en el entorno gana sobre el archivo.
            var key = line[..separator].TrimEnd();
            if (Environment.GetEnvironmentVariable(key) is null)
                Environment.SetEnvironmentVariable(key, line[(separator + 1)..]);
        }
    }
}
