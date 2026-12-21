import { createContext } from "react"

// profile: datos del usuario (null mientras carga o si falló) · setProfile: actualiza lo que ven el navbar y las páginas
export const ProfileContext = createContext({
    profile: null,
    loading: true,
    setProfile: () => {},
    reload: () => {},
})
