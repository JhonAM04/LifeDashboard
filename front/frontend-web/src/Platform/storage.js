// Almacenamiento clave-valor persistente. Todas las funciones son asíncronas porque en React Native
// (SecureStore) lo son; en la web es localStorage y se ejecuta al instante.
export const storage = {
    getItem: async (key) => {
        try {
            return localStorage.getItem(key)
        } catch {
            return null
        }
    },
    setItem: async (key, value) => {
        try {
            localStorage.setItem(key, value)
        } catch {
            // Sin almacenamiento disponible (modo privado, cuota llena): la sesión dura solo mientras la app esté abierta.
        }
    },
    removeItem: async (key) => {
        try {
            localStorage.removeItem(key)
        } catch {
            // Igual que arriba
        }
    },
}
