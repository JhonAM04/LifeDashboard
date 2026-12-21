# Life Dashboard — app móvil

React Native + Expo (SDK 57). Comparte con la web la lógica de datos y de sesión; las pantallas son propias.

## Probar en tu teléfono

El teléfono no puede leer el `localhost` de tu PC, así que la API tiene que estar visible en la red:

1. **Arranca la API escuchando en la red local** (perfil `lan`, puerto 5259):

   ```bash
   cd Back/lifeDashboard
   dotnet run -c Release --launch-profile lan
   ```

2. **Abre el puerto en el firewall de Windows** (una sola vez). La primera vez que la API escucha en la red,
   Windows pregunta si permitir el acceso: elige **Redes privadas**. O, en PowerShell **como administrador**:

   ```powershell
   New-NetFirewallRule -DisplayName "Life Dashboard API 5259" -Direction Inbound -Protocol TCP -LocalPort 5259 -Action Allow -Profile Private
   ```

3. **Teléfono y PC en la misma red Wi-Fi**, y arranca la app:

   ```bash
   cd Movil/mobile-app
   npx expo start
   ```

   Escanea el QR con Expo Go. La app toma la IP de tu PC del propio Expo, no hay que configurar nada.

Si algo no conecta, abre `http://<IP-de-tu-PC>:5259/api/profile` en el navegador del teléfono: debe responder 401.
Para apuntar a otro servidor, ver `.env.example`.

## Lógica compartida con la web

`src/Utils`, `src/Hooks` y `src/Context` son copias de `front/frontend-web/src`. **No se editan aquí**: se cambian en la
web y se sincronizan con:

```bash
npm run sync:shared
```

Lo que cambia por plataforma vive en `src/Platform` (almacenamiento seguro, avisos, imágenes, subida de archivos).

## Comandos

```bash
npx tsc --noEmit    # tipos
npx expo lint       # lint
npx expo-doctor     # revisa dependencias
```

## Antes de publicar

Las compilaciones de producción bloquean HTTP sin cifrar (Android e iOS): hace falta una API con HTTPS.
