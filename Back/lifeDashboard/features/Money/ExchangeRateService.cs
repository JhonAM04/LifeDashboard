using System.Text.Json;
using lifeDashboard.data;
using Microsoft.EntityFrameworkCore;

namespace lifeDashboard.features.Money;

// Los tipos de cambio de referencia de todas las monedas, frente al dólar.
//
// Vienen de una API gratuita sin clave (ExchangeRate-API, versión abierta) y, si esa falla, de otra de respaldo. La API actualiza
// una vez al día y limita las peticiones, así que aquí se guarda lo último que se trajo (en memoria y en la tabla ExchangeRates,
// para que un reinicio o una instancia nueva no vuelva a pedirlo) y solo se renueva cuando tiene más de MaxAgeHours horas. Si la
// consulta falla no se reintenta hasta pasados RetryMinutes minutos y mientras tanto se usa lo último que se tenía, aunque sea viejo.
//
// Nadie más llama a estas APIs: ni el navegador ni el teléfono. Los clientes piden los tipos de cambio al servidor.
public class ExchangeRateService
{
    public const string AttributionName = "ExchangeRate-API";
    public const string AttributionUrl = "https://www.exchangerate-api.com";

    private const string DefaultPrimaryUrl = "https://open.er-api.com/v6/latest/USD";
    private const string DefaultFallbackUrl = "https://latest.currency-api.pages.dev/v1/currencies/usd.json";
    private const string FallbackName = "currency-api";
    // Una respuesta con menos monedas que esto se toma por rota
    private const int MinCurrencies = 40;

    private readonly IServiceScopeFactory _scopes;
    private readonly IHttpClientFactory _http;
    private readonly IConfiguration _configuration;
    private readonly ILogger<ExchangeRateService> _logger;
    private readonly SemaphoreSlim _lock = new(1, 1);

    private RateSnapshot? _snapshot;
    private bool _loadedFromDatabase;
    private DateTime _lastAttempt = DateTime.MinValue;

    public ExchangeRateService(IServiceScopeFactory scopes, IHttpClientFactory http, IConfiguration configuration, ILogger<ExchangeRateService> logger)
    {
        _scopes = scopes;
        _http = http;
        _configuration = configuration;
        _logger = logger;
    }

    private string PrimaryUrl => _configuration["ExchangeRates:PrimaryUrl"] ?? DefaultPrimaryUrl;
    private string FallbackUrl => _configuration["ExchangeRates:FallbackUrl"] ?? DefaultFallbackUrl;
    private TimeSpan MaxAge => TimeSpan.FromHours(_configuration.GetValue("ExchangeRates:MaxAgeHours", 12.0));
    private TimeSpan RetryDelay => TimeSpan.FromMinutes(_configuration.GetValue("ExchangeRates:RetryMinutes", 10.0));

    private bool IsStale(RateSnapshot snapshot) => DateTime.UtcNow - snapshot.FetchedAt > MaxAge;

    // Lo último que se sabe, renovándolo si ya es viejo. null solo si nunca se pudo traer nada (ni hay nada guardado).
    public async Task<RateSnapshot?> GetSnapshotAsync(CancellationToken ct = default)
    {
        var snapshot = _snapshot;
        if (snapshot == null && !_loadedFromDatabase) snapshot = await LoadFromDatabaseAsync(ct);
        if (snapshot != null && !IsStale(snapshot)) return snapshot;

        return await RefreshAsync(ct) ?? _snapshot ?? snapshot;
    }

    // Cuántas unidades de `to` vale 1 de `from`. null si falta alguna de las dos monedas en la tabla.
    public async Task<decimal?> GetRateAsync(string from, string to, CancellationToken ct = default)
    {
        if (from == to) return 1m;

        var snapshot = await GetSnapshotAsync(ct);
        if (snapshot == null) return null;
        if (!snapshot.PerUsd.TryGetValue(from, out var perUsdFrom) || !snapshot.PerUsd.TryGetValue(to, out var perUsdTo) || perUsdFrom <= 0)
            return null;

        return Math.Round(perUsdTo / perUsdFrom, 8, MidpointRounding.AwayFromZero);
    }

    private async Task<RateSnapshot?> LoadFromDatabaseAsync(CancellationToken ct)
    {
        await _lock.WaitAsync(ct);
        try
        {
            if (_snapshot != null || _loadedFromDatabase) return _snapshot;

            using var scope = _scopes.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var rows = await context.ExchangeRates.AsNoTracking().ToListAsync(ct);
            _loadedFromDatabase = true;
            if (rows.Count > 0)
            {
                var latest = rows.OrderByDescending(r => r.FetchedAt).First();
                _snapshot = new RateSnapshot(rows.ToDictionary(r => r.Code, r => r.PerUsd), latest.FetchedAt, latest.Source);
            }
            return _snapshot;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Sin la tabla (migración pendiente) o sin base de datos: se sigue sin tipos de cambio y se reintenta en la próxima petición
            _logger.LogWarning("No se pudieron leer los tipos de cambio guardados. Tipo de error: {ErrorType}", ex.GetType().Name);
            return null;
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task<RateSnapshot?> RefreshAsync(CancellationToken ct)
    {
        if (DateTime.UtcNow - _lastAttempt < RetryDelay) return null;

        await _lock.WaitAsync(ct);
        try
        {
            // Otra petición pudo renovarlo mientras esta esperaba
            var current = _snapshot;
            if (current != null && !IsStale(current)) return current;
            if (DateTime.UtcNow - _lastAttempt < RetryDelay) return null;

            _lastAttempt = DateTime.UtcNow;
            var fetched = await FetchAsync(ct);
            if (fetched == null) return null;

            _snapshot = fetched;
            _loadedFromDatabase = true;
            await SaveAsync(fetched, ct);
            return fetched;
        }
        finally
        {
            _lock.Release();
        }
    }

    private async Task<RateSnapshot?> FetchAsync(CancellationToken ct)
    {
        var sources = new (string Url, string Name, Func<JsonElement, Dictionary<string, decimal>?> Parse)[]
        {
            (PrimaryUrl, AttributionName, ParsePrimary),
            (FallbackUrl, FallbackName, ParseFallback),
        };

        foreach (var (url, name, parse) in sources)
        {
            try
            {
                var client = _http.CreateClient("rates");
                using var response = await client.GetAsync(url, ct);
                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("La API de tipos de cambio {Source} respondió {Status}.", name, (int)response.StatusCode);
                    continue;
                }

                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                using var document = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
                var rates = parse(document.RootElement);
                if (rates != null && rates.Count >= MinCurrencies && rates.GetValueOrDefault("USD") == 1m)
                    return new RateSnapshot(rates, DateTime.UtcNow, name);

                _logger.LogWarning("La API de tipos de cambio {Source} respondió algo que no se entiende.", name);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning("No se pudo consultar la API de tipos de cambio {Source}. Tipo de error: {ErrorType}", name, ex.GetType().Name);
            }
        }
        return null;
    }

    // { "result": "success", "rates": { "USD": 1, "PEN": 3.43997, ... } }
    private static Dictionary<string, decimal>? ParsePrimary(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object) return null;
        if (!root.TryGetProperty("result", out var result) || result.GetString() != "success") return null;
        return root.TryGetProperty("rates", out var rates) ? ReadRates(rates) : null;
    }

    // { "date": "2026-10-09", "usd": { "pen": 3.43987, ... } } (trae también criptomonedas: solo se toman las monedas conocidas)
    private static Dictionary<string, decimal>? ParseFallback(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object) return null;
        return root.TryGetProperty("usd", out var rates) ? ReadRates(rates) : null;
    }

    private static Dictionary<string, decimal>? ReadRates(JsonElement element)
    {
        if (element.ValueKind != JsonValueKind.Object) return null;

        var rates = new Dictionary<string, decimal>(StringComparer.Ordinal);
        foreach (var property in element.EnumerateObject())
        {
            var code = property.Name.ToUpperInvariant();
            if (!Currencies.IsValid(code) || property.Value.ValueKind != JsonValueKind.Number) continue;
            if (!property.Value.TryGetDecimal(out var value) || value <= 0) continue;
            rates[code] = value;
        }
        return rates;
    }

    private async Task SaveAsync(RateSnapshot snapshot, CancellationToken ct)
    {
        try
        {
            using var scope = _scopes.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await using var transaction = await context.Database.BeginTransactionAsync(ct);
            await context.ExchangeRates.ExecuteDeleteAsync(ct);
            context.ExchangeRates.AddRange(snapshot.PerUsd.Select(pair => new ExchangeRate
            {
                Code = pair.Key,
                PerUsd = pair.Value,
                FetchedAt = snapshot.FetchedAt,
                Source = snapshot.Source,
            }));
            await context.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Lo traído sigue valiendo en memoria; solo no sobrevivirá a un reinicio
            _logger.LogWarning("No se pudieron guardar los tipos de cambio. Tipo de error: {ErrorType}", ex.GetType().Name);
        }
    }
}

// PerUsd: cuántas unidades de cada moneda vale 1 dólar. FetchedAt: cuándo se consultó. Source: qué API respondió.
public record RateSnapshot(IReadOnlyDictionary<string, decimal> PerUsd, DateTime FetchedAt, string Source);
