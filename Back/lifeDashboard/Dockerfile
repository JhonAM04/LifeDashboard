# syntax=docker/dockerfile:1

# Life Dashboard (API .NET 10) — imagen en dos etapas: compila con el SDK y ejecuta solo con el runtime de ASP.NET.
#
# Construir (desde esta carpeta, la del Dockerfile):
#   docker build -t life-dashboard-api .
#
# Ejecutar (la imagen NO trae contraseñas ni secretos: se pasan como variables de entorno; están en los archivos .env y .env.supabase de esta carpeta):
#   docker run -d --name life-dashboard-api -p 5259:8080 \
#     --env-file .env --env-file .env.supabase \
#     -v life-dashboard-uploads:/app/wwwroot/uploads \
#     life-dashboard-api
#
# Variables que necesita el API (completa las que faltan en el .env):
#   ConnectionStrings__DefaultConnection   cadena de conexión a PostgreSQL
#   JwtSettings__Secret                    clave de los JWT, larga y aleatoria (32 o más caracteres)
#   JwtSettings__Issuer, __Audience        deben estar definidas: el API valida los tokens contra ellas
#   Smtp__Host, __Port, __SenderEmail, __Username, __Password
# Opcionales: JwtSettings__AccessTokenMinutes (480), JwtSettings__RefreshTokenDays (30), Subscriptions__UtcOffsetHours (-5,
# hora de Perú), Subscriptions__BackgroundProcessing (true/false), EmailVerification__MaxEmailsPerIp (10) y
# EmailVerification__IpWindowMinutes (60).
#
# La app NO crea las tablas: aplica las migraciones a la base antes (dotnet ef database update) o el API dará errores de base de datos.

# ---------- Etapa 1: compilación ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Primero solo el .csproj: mientras no cambien los paquetes, Docker reutiliza esta capa y no vuelve a descargarlos.
COPY lifeDashboard.csproj ./
RUN dotnet restore lifeDashboard.csproj

COPY . ./
RUN dotnet publish lifeDashboard.csproj -c Release -o /app/publish --no-restore -p:UseAppHost=false

# ---------- Etapa 2: ejecución ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

# La imagen escucha en HTTP por el 8080 (el HTTPS lo pone quien esté delante: Nginx, Render, Azure, etc.).
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080

COPY --from=build /app/publish ./

# Las fotos de perfil se guardan en wwwroot/uploads/avatars y Program.cs crea esa carpeta al arrancar. El contenedor corre como
# usuario sin privilegios (no puede escribir en /app), así que se crea ya y se le da permiso. Monta ahí un volumen para
# conservar las fotos al recrear el contenedor (ver el -v de arriba).
RUN mkdir -p /app/wwwroot/uploads/avatars && chown -R $APP_UID /app/wwwroot

USER $APP_UID
ENTRYPOINT ["dotnet", "lifeDashboard.dll"]
