using System.Collections.Concurrent;
using System.Security.Claims;
using Microsoft.AspNetCore.Mvc.Filters;

namespace lifeDashboard.features.Finance;

// Registra los cobros automáticos de las suscripciones mientras la API está encendida: una pasada al arrancar y otra
// cada media hora. Si la API estuvo apagada, el filtro de abajo (y esta pasada al arrancar) ponen al día lo que se saltó.
// Se puede desactivar con Subscriptions:BackgroundProcessing = false (útil al correr varias copias de la API).
public class SubscriptionProcessor : BackgroundService
{
    private static readonly TimeSpan StartupDelay = TimeSpan.FromSeconds(20);
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(30);

    private readonly IServiceScopeFactory _scopes;
    private readonly IConfiguration _configuration;
    private readonly ILogger<SubscriptionProcessor> _logger;

    public SubscriptionProcessor(IServiceScopeFactory scopes, IConfiguration configuration, ILogger<SubscriptionProcessor> logger)
    {
        _scopes = scopes;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_configuration.GetValue("Subscriptions:BackgroundProcessing", true)) return;

        try
        {
            await Task.Delay(StartupDelay, stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // Un contexto nuevo por pasada: no arrastra datos en memoria de la anterior
                    using var scope = _scopes.CreateScope();
                    var service = scope.ServiceProvider.GetRequiredService<SubscriptionService>();
                    var charged = await service.ProcessAllDueAsync(stoppingToken);
                    if (charged > 0) _logger.LogInformation("Suscripciones: se registraron {Count} cobro(s) automático(s).", charged);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    _logger.LogError("Falló la pasada de suscripciones. Tipo de error: {ErrorType}", ex.GetType().Name);
                }

                await Task.Delay(Interval, stoppingToken);
            }
        }
        catch (OperationCanceledException)
        {
            // La API se está apagando
        }
    }
}

// Antes de atender una petición de Finanzas o del Dashboard, registra los cobros automáticos vencidos del usuario,
// para que sus saldos y gráficos ya los incluyan aunque la pasada de fondo no haya corrido todavía.
// Como mucho una vez cada 30 segundos por usuario, para no sumar una consulta a cada petición.
// Las peticiones simultáneas del mismo usuario (la app pide varias cosas a la vez al abrir) esperan a que termine
// la pasada en curso: así ninguna lee el saldo antes de que se registre el cobro.
public class SubscriptionCatchUpFilter : IAsyncActionFilter
{
    private static readonly TimeSpan MinInterval = TimeSpan.FromSeconds(30);
    private static readonly ConcurrentDictionary<Guid, DateTime> LastRun = new();
    private static readonly ConcurrentDictionary<Guid, SemaphoreSlim> Gates = new();

    private readonly SubscriptionService _service;
    private readonly ILogger<SubscriptionCatchUpFilter> _logger;

    public SubscriptionCatchUpFilter(SubscriptionService service, ILogger<SubscriptionCatchUpFilter> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var claim = context.HttpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (Guid.TryParse(claim, out var userId))
        {
            var ct = context.HttpContext.RequestAborted;
            var gate = Gates.GetOrAdd(userId, _ => new SemaphoreSlim(1, 1));
            await gate.WaitAsync(ct);
            try
            {
                if (!LastRun.TryGetValue(userId, out var last) || DateTime.UtcNow - last >= MinInterval)
                {
                    try
                    {
                        await _service.ProcessDueAsync(userId, ct);
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        // Un fallo aquí no debe tumbar la petición del usuario; la próxima pasada lo reintenta
                        _logger.LogError("No se pudieron poner al día las suscripciones. Tipo de error: {ErrorType}", ex.GetType().Name);
                    }
                    finally
                    {
                        LastRun[userId] = DateTime.UtcNow;
                    }
                }
            }
            finally
            {
                gate.Release();
            }
        }

        await next();
    }
}
