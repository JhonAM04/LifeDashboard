import Constants from "expo-constants"

// URL base de la API. Define EXPO_PUBLIC_API_URL (ver .env.example) para apuntar a otro servidor.
// Si no está definida, en desarrollo se usa la IP de tu PC, que Expo ya conoce: así el teléfono (Expo Go)
// llega a la API sin configurar nada. En el navegador cae a localhost.
const devHost = Constants.expoConfig?.hostUri?.split(":")[0]

export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? `http://${devHost ?? "localhost"}:5259/api`
