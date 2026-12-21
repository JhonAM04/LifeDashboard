# Platform

Todo lo que toca APIs del navegador vive aquí. El resto de `src/Utils` y `src/Hooks` no usa `window`,
`document`, `localStorage` ni el router, así que se puede compartir con la app de React Native.

Para React Native hay que reemplazar estos archivos manteniendo la misma interfaz:

| Archivo | Web | React Native |
|---|---|---|
| `config.js` | `import.meta.env.VITE_API_URL` | `process.env.EXPO_PUBLIC_API_URL` |
| `storage.js` | `localStorage` | `expo-secure-store` (tokens) |
| `notify.js` | `sonner` | un toast nativo (ej. `burnt` o `react-native-toast-message`) |
| `upload.js` | `FormData` + `Blob` | `FormData` con `{ uri, name, type }` |
| `image.js` | canvas (recorte a cuadrado) | `expo-image-manipulator` |
| `useReducedMotion.js` | `matchMedia` | `AccessibilityInfo.isReduceMotionEnabled` |
| `fireworks.js` | canvas a pantalla completa | Skia o Lottie |

Lo que sigue siendo solo de la web y se rehace por pantalla: componentes de `src/Components`, `src/Pages`,
`src/Guards` (rutas), `src/Layouts` y `Components/SessionManager.jsx`.
