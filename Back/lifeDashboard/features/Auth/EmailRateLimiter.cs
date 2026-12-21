using System.Net;
using System.Net.Sockets;

namespace lifeDashboard.features.Auth;

public sealed class EmailReservation
{
    internal EmailReservation(string key, DateTime at)
    {
        Key = key;
        At = at;
    }

    public string Key { get; }
    public DateTime At { get; }
}

// Tope de correos de verificación por IP, con ventana deslizante y en memoria (una sola instancia de la API).
// El cupo se reserva antes de enviar y se devuelve si el correo no llega a salir, así que un fallo de SMTP no cuenta.
// Ajustable con EmailVerification:MaxEmailsPerIp (10) y EmailVerification:IpWindowMinutes (60).
public sealed class EmailRateLimiter
{
    private static readonly TimeSpan SweepEvery = TimeSpan.FromMinutes(5);
    private readonly object _gate = new();
    private readonly Dictionary<string, List<EmailReservation>> _sends = new();
    private readonly int _max;
    private readonly TimeSpan _window;
    private DateTime _lastSweep = DateTime.UtcNow;

    public EmailRateLimiter(IConfiguration config)
    {
        _max = Math.Max(1, config.GetValue("EmailVerification:MaxEmailsPerIp", 10));
        _window = TimeSpan.FromMinutes(Math.Max(1, config.GetValue("EmailVerification:IpWindowMinutes", 60)));
    }

    // IPv4 tal cual; IPv6 por prefijo /64, porque cada conexión recibe un bloque entero y no una sola dirección.
    public static string KeyFor(IPAddress? ip)
    {
        if (ip == null) return "unknown";
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
        if (ip.AddressFamily != AddressFamily.InterNetworkV6) return ip.ToString();
        var bytes = ip.GetAddressBytes();
        Array.Clear(bytes, 8, 8);
        return $"{new IPAddress(bytes)}/64";
    }

    // Devuelve null cuando la IP ya agotó su cupo; retryAfter dice cuándo se libera el siguiente.
    public EmailReservation? TryReserve(IPAddress? ip, out TimeSpan retryAfter)
    {
        var key = KeyFor(ip);
        lock (_gate)
        {
            var now = DateTime.UtcNow;
            Sweep(now);
            if (!_sends.TryGetValue(key, out var slots)) _sends[key] = slots = new List<EmailReservation>();
            slots.RemoveAll(s => s.At <= now - _window);
            if (slots.Count >= _max)
            {
                retryAfter = slots[0].At + _window - now;
                return null;
            }
            var reservation = new EmailReservation(key, now);
            slots.Add(reservation);
            retryAfter = TimeSpan.Zero;
            return reservation;
        }
    }

    public void Cancel(EmailReservation reservation)
    {
        lock (_gate)
        {
            if (_sends.TryGetValue(reservation.Key, out var slots)) slots.Remove(reservation);
        }
    }

    // Evita que el diccionario crezca con IP que ya no vuelven.
    private void Sweep(DateTime now)
    {
        if (now - _lastSweep < SweepEvery) return;
        _lastSweep = now;
        foreach (var key in _sends.Keys.ToList())
        {
            var slots = _sends[key];
            slots.RemoveAll(s => s.At <= now - _window);
            if (slots.Count == 0) _sends.Remove(key);
        }
    }
}
