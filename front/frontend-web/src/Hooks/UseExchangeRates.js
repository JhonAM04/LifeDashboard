import { useEffect, useSyncExternalStore } from "react"
import { rateBetween } from "../Utils/Rates"
import useApi from "./UseApi"

// Los tipos de cambio de referencia que manda el servidor, guardados fuera de React: los piden varios formularios a la vez y el
// servidor solo los renueva cada pocas horas, así que se vuelven a pedir como mucho cada media hora. Compartido con la app móvil.
const REFRESH_MS = 30 * 60 * 1000

let state = { status: "idle", data: null, fetchedAt: 0 }
const listeners = new Set()

const setState = (next) => {
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

const getState = () => state

// data: { base, updatedAt, source, attributionName, attributionUrl, rates } o null. rates va vacío si el servidor aún no tiene ninguno.
// status: idle | loading | ready | failed. rateFor(from, to): el cambio de hoy o null si no se conoce.
const useExchangeRates = ({ enabled = true } = {}) => {
    const { apiGetRates } = useApi()
    const snapshot = useSyncExternalStore(subscribe, getState, getState)

    useEffect(() => {
        if (!enabled || state.status === "loading") return
        if (state.data && Date.now() - state.fetchedAt < REFRESH_MS) return

        setState({ status: "loading" })
        apiGetRates()
            .then((data) => setState({ status: "ready", data, fetchedAt: Date.now() }))
            // Con datos viejos se sigue usando lo último que se tenía
            .catch(() => setState({ status: state.data ? "ready" : "failed" }))
    }, [enabled, apiGetRates])

    const rates = snapshot.data?.rates ?? null
    return {
        status: snapshot.status,
        data: snapshot.data,
        rates,
        rateFor: (from, to) => rateBetween(rates, from, to),
    }
}

export default useExchangeRates
