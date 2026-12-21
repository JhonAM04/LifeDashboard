// Estado de la apariencia que está en uso (fuera de React, para que lo lean tanto los componentes como el código que pinta la página),
// compartido con la app móvil. Se recuerda en este equipo para que la app se vea bien desde el primer momento, también en el login;
// ya con la sesión iniciada, manda lo que está guardado en la cuenta (ver Hooks/UseAppearance.js).
import { storage } from "../Platform/storage"
import { DEFAULT_APPEARANCE, normalizeAppearance, sameAppearance } from "./Appearance"

const STORAGE_KEY = "appearance"

let current = DEFAULT_APPEARANCE
const listeners = new Set()

export const getAppearance = () => current

export const subscribeAppearance = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

// Solo avisa si algo cambió. El objeto actual solo se reemplaza cuando cambia: se puede comparar por identidad.
const publish = (next) => {
    if (sameAppearance(next, current)) return false
    current = next
    listeners.forEach((listener) => listener())
    return true
}

// Carga lo recordado en este equipo. Se espera antes de pintar la app para que no se vea un instante con el diseño por defecto.
export const initAppearance = async () => {
    try {
        const raw = await storage.getItem(STORAGE_KEY)
        if (raw) publish(normalizeAppearance(JSON.parse(raw)))
    } catch {
        // Lo guardado está dañado o no se puede leer: se queda el diseño por defecto
    }
}

// Cambia la apariencia (y la recuerda en este equipo)
export const setAppearance = (next) => {
    const normalized = normalizeAppearance(next)
    if (publish(normalized)) storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
}
