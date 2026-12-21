import { Platform } from "react-native"
import * as SecureStore from "expo-secure-store"

// Almacenamiento clave-valor persistente para la sesión. En el teléfono va cifrado (Keychain / Keystore).
// SecureStore no existe en web (solo vista previa en el navegador), donde se usa localStorage.
const isWeb = Platform.OS === "web"

export const storage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return isWeb ? localStorage.getItem(key) : await SecureStore.getItemAsync(key)
    } catch {
      return null
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (isWeb) localStorage.setItem(key, value)
      else await SecureStore.setItemAsync(key, value)
    } catch {
      // Sin almacenamiento disponible: la sesión dura solo mientras la app esté abierta.
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      if (isWeb) localStorage.removeItem(key)
      else await SecureStore.deleteItemAsync(key)
    } catch {
      // Igual que arriba
    }
  },
}
