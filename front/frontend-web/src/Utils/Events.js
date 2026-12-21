// Bus de eventos mínimo y sin dependencias de plataforma (reemplaza a window.dispatchEvent).
const listeners = new Map()

// Devuelve la función para dejar de escuchar. Pensado para useEffect: useEffect(() => on(evento, fn), [fn])
export const on = (event, handler) => {
    if (!listeners.has(event)) listeners.set(event, new Set())
    listeners.get(event).add(handler)
    return () => listeners.get(event)?.delete(handler)
}

export const emit = (event, payload) => {
    listeners.get(event)?.forEach((handler) => handler(payload))
}
