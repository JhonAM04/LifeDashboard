using System.Security.Cryptography;
using System.Text;

namespace lifeDashboard.features.Auth;

// La única regla de contraseña de la app: entre 6 y 100 caracteres. Se aplica al registrarse, al iniciar sesión
// y al cambiarla desde el perfil. Los clientes (web y móvil) usan los mismos límites.
public static class PasswordRules
{
    public const int MinLength = 6;
    public const int MaxLength = 100;
    public const string Message = "La contraseña debe tener entre 6 y 100 caracteres.";

    // null si la contraseña cumple la regla; si no, el mensaje para el usuario
    public static string? Validate(string? password) =>
        password is { Length: >= MinLength and <= MaxLength } ? null : Message;
}

// Guardado y comprobación de contraseñas.
//
// BCrypt solo lee los primeros 72 bytes: con un máximo de 100 caracteres, lo que pasara de ahí no contaría (dos
// contraseñas que solo difieren al final entrarían igual a la misma cuenta). Por eso una contraseña de más de 72 bytes
// se resume primero con SHA-384 (64 caracteres) y ese resumen es lo que entra a BCrypt. Las de 72 bytes o menos se
// tratan exactamente como siempre, así que todas las contraseñas ya guardadas siguen funcionando.
public static class Passwords
{
    private const int BcryptMaxBytes = 72;

    private static bool IsLong(string password) => Encoding.UTF8.GetByteCount(password) > BcryptMaxBytes;

    private static string Prepare(string password) =>
        IsLong(password) ? Convert.ToBase64String(SHA384.HashData(Encoding.UTF8.GetBytes(password))) : password;

    public static string Hash(string password) => BCrypt.Net.BCrypt.HashPassword(Prepare(password));

    public static bool Verify(string password, string hash)
    {
        if (BCrypt.Net.BCrypt.Verify(Prepare(password), hash)) return true;
        return IsLong(password) && VerifyLegacy(password, hash);
    }

    // Cuentas anteriores a este cambio: una contraseña de más de 72 bytes se guardó cortada a 72 (BCrypt la truncaba
    // en silencio). Se sigue aceptando para que esas cuentas no queden bloqueadas; al cambiar la contraseña se
    // vuelve a guardar bien. No debilita las cuentas nuevas: su hash es del resumen, no del texto cortado.
    private static bool VerifyLegacy(string password, string hash)
    {
        try
        {
            return BCrypt.Net.BCrypt.Verify(password, hash);
        }
        catch (ArgumentException)
        {
            return false;
        }
    }
}
