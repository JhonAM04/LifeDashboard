// URL base de la API. En Expo sería process.env.EXPO_PUBLIC_API_URL.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5259/api"

// Enlace de descarga del APK de Android que muestra la página para teléfonos. Si no se define, el botón aparece desactivado.
export const APK_URL = import.meta.env.VITE_APK_URL ?? ""
