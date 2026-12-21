import { useCallback, useEffect, useRef, useSyncExternalStore } from "react"
import { DEFAULT_APPEARANCE } from "../Utils/Appearance"
import { getAppearance, setAppearance, subscribeAppearance } from "../Utils/AppearanceStore"
import useApi from "./UseApi"

// La apariencia en uso. Se vuelve a pintar el componente cuando cambia.
export const useAppearance = () => useSyncExternalStore(subscribeAppearance, getAppearance)

// Carga una vez las preferencias de la cuenta (se usa dentro de la parte con sesión): lo guardado en la cuenta manda sobre lo
// recordado en este equipo, y así el diseño es el mismo en la web y en el móvil.
export const useAccountAppearance = () => {
    const { apiGetPreferences } = useApi()

    useEffect(() => {
        let cancelled = false
        const before = getAppearance()
        apiGetPreferences()
            // Si el usuario ya cambió algo mientras llegaba la respuesta, se respeta lo suyo
            .then((saved) => !cancelled && getAppearance() === before && setAppearance(saved))
            // Sin conexión se queda con lo recordado en este equipo
            .catch(() => undefined)
        return () => {
            cancelled = true
        }
    }, [apiGetPreferences])
}

// Para la pantalla de preferencias: cada cambio se ve al instante, se recuerda en el equipo y se guarda en la cuenta. Si se
// elige varias veces seguidas, solo se envía lo último (los guardados van de uno en uno). onSaveError recibe el error si no se pudo guardar.
export const useAppearanceSettings = (onSaveError) => {
    const { apiUpdatePreferences } = useApi()
    const appearance = useAppearance()
    const queue = useRef({ pending: null, saving: false })
    const errorHandler = useRef(onSaveError)

    useEffect(() => {
        errorHandler.current = onSaveError
    })

    const flush = useCallback(async () => {
        const state = queue.current
        if (state.saving) return
        state.saving = true
        try {
            while (state.pending) {
                const next = state.pending
                state.pending = null
                try {
                    await apiUpdatePreferences(next)
                } catch (error) {
                    errorHandler.current?.(error)
                }
            }
        } finally {
            state.saving = false
        }
    }, [apiUpdatePreferences])

    const save = useCallback(
        (next) => {
            setAppearance(next)
            queue.current.pending = getAppearance()
            flush()
        },
        [flush],
    )

    const update = useCallback((patch) => save({ ...getAppearance(), ...patch }), [save])
    const reset = useCallback(() => save(DEFAULT_APPEARANCE), [save])

    return { appearance, update, reset }
}
