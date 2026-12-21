using lifeDashboard.common;
using lifeDashboard.data;
using lifeDashboard.features.Auth;
using lifeDashboard.features.Dashboard;
using lifeDashboard.features.Finance;
using lifeDashboard.features.Imports;
using lifeDashboard.features.Money;
using lifeDashboard.services;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;

// UseStaticFiles solo sirve wwwroot si la carpeta ya existe cuando arranca la app. Las fotos de perfil
// se guardan ahí: sin esto, la primera foto subida daría 404 hasta reiniciar el servidor.
Directory.CreateDirectory(Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", "avatars"));

// Desarrollo local: las variables del archivo .env (por ejemplo el SMTP) se cargan como variables de entorno, igual que hace
// Docker con --env-file. En producción y en el contenedor no se lee: allí las variables ya vienen del entorno.
if (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development")
    DotEnv.Load(Path.Combine(Directory.GetCurrentDirectory(), ".env"));

var builder = WebApplication.CreateBuilder(args);

// Orígenes del frontend con permiso CORS: los de desarrollo (Vite en 5173, Create React App en 3000) y, en producción, los que se
// listen separados por comas en Cors:AllowedOrigins (variable Cors__AllowedOrigins), por ejemplo https://mi-demo.web.app
var allowedOrigins = new[] { "http://localhost:5173", "http://localhost:3000","http://localhost:5174" }
    .Concat((builder.Configuration["Cors:AllowedOrigins"] ?? "")
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
    .Select(origin => origin.TrimEnd('/'))
    .Distinct()
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// Detrás de un proxy (Cloud Run, Nginx...) la conexión llega desde el proxy, no desde el usuario. Con ForwardedHeaders:Enabled=true
// se toma la IP real de X-Forwarded-For (el límite de correos por IP la necesita). Solo se activa donde hay un proxy de confianza
// que escribe esa cabecera: en local un cliente podría falsificarla. Con el límite por defecto (1) se usa la última IP de la
// cadena, la que añadió el proxy, y no una que el cliente haya puesto antes.
var useForwardedHeaders = builder.Configuration.GetValue("ForwardedHeaders:Enabled", false);
if (useForwardedHeaders)
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    });
}

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = jwtSettings["Secret"]!;
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
    };
});

builder.Services.AddAuthorization();
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddSingleton<EmailRateLimiter>();
// Tipos de cambio: un servicio único que guarda lo último que trajo de la API gratuita (y la API se consulta como mucho cada pocas horas)
builder.Services.AddHttpClient("rates", client =>
{
    client.Timeout = TimeSpan.FromSeconds(8);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("LifeDashboard/1.0");
});
builder.Services.AddSingleton<ExchangeRateService>();
builder.Services.AddScoped<MoneyService>();
builder.Services.AddScoped<DashboardService>();
builder.Services.AddScoped<SubscriptionService>();
builder.Services.AddScoped<StatementImportService>();
builder.Services.AddScoped<CardStatementImportService>();
builder.Services.AddScoped<SubscriptionCatchUpFilter>();
builder.Services.AddHostedService<SubscriptionProcessor>();
builder.Services.AddControllers();

var app = builder.Build();
if (useForwardedHeaders) app.UseForwardedHeaders();
app.UseStaticFiles();

app.UseCors("AllowFrontend");

app.UseAuthentication(); // Primero autentica (¿Quién eres?)
app.UseAuthorization();  // Segundo autoriza (¿Tienes permiso?)


app.MapControllers();

app.Run();

