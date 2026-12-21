import axios from "axios"
import { API_URL } from "./Api"
import { clearSession, getRefreshToken, getTokenExpiry, saveSession } from "./Auth"
import { emit } from "./Events"

// Se emite cuando la sesión termina (cierre voluntario o renovación rechazada). La plataforma decide
// qué hacer: la web navega al login.
export const SESSION_ENDED_EVENT = "session:ended"

// El JWT se renueva cuando faltan menos de 30 minutos para que venza (o el 25 % de su vida, si es más corta).
const DEFAULT_MARGIN_MS = 30 * 60 * 1000
const MIN_DELAY_MS = 30 * 1000
const OFFLINE_RETRY_MS = 60 * 1000
const MAX_TIMEOUT_MS = 2 ** 31 - 1

let inFlight = null
let timer = null
let lifetimeMs = null // vida del JWT recién emitido; desconocida si la sesión se cargó del almacenamiento

const margin = () => Math.min(DEFAULT_MARGIN_MS, lifetimeMs ? lifetimeMs * 0.25 : DEFAULT_MARGIN_MS)

const expiresSoon = () => {
    const expiry = getTokenExpiry()
    return expiry == null || expiry - Date.now() < margin()
}

const stopTimer = () => {
    if (timer) clearTimeout(timer)
    timer = null
}

const scheduleRefresh = (delayMs) => {
    stopTimer()
    timer = setTimeout(() => {
        timer = null
        refreshSession().catch((error) => {
            // Sin conexión no se pierde la sesión: se reintenta en un minuto
            if (!error.response) scheduleRefresh(OFFLINE_RETRY_MS)
        })
    }, Math.min(delayMs, MAX_TIMEOUT_MS))
}

// Programa la próxima renovación según cuándo vence el JWT actual
export const startAutoRefresh = () => {
    stopTimer()
    const expiry = getTokenExpiry()
    if (!getRefreshToken() || expiry == null) return
    scheduleRefresh(Math.max(expiry - margin() - Date.now(), MIN_DELAY_MS))
}

export const stopAutoRefresh = stopTimer

// Guarda las credenciales que devolvió el servidor (login, renovación, cambio de contraseña) y programa la renovación
export const adoptSession = ({ token, refreshToken }) => {
    saveSession({ token, refreshToken })
    const lifetime = (getTokenExpiry() ?? 0) - Date.now()
    lifetimeMs = lifetime > 0 ? lifetime : null
    startAutoRefresh()
}

export const endSession = (reason) => {
    stopTimer()
    lifetimeMs = null
    clearSession()
    emit(SESSION_ENDED_EVENT, { reason })
}

// Cambia el refresh token por un par nuevo. Si hay varias llamadas a la vez comparten la misma petición
// (el servidor rota el token en cada uso, así que dos renovaciones simultáneas se estorbarían).
export const refreshSession = () => {
    if (inFlight) return inFlight

    const refreshToken = getRefreshToken()
    if (!refreshToken) return Promise.reject(new Error("No hay una sesión que renovar."))

    const attempt = axios
        .post(`${API_URL}/auth/refresh`, { RefreshToken: refreshToken })
        .then(({ data }) => {
            adoptSession(data)
            return data
        })
        .catch((error) => {
            // El servidor lo rechazó (vencido, revocado o reutilizado): la sesión terminó.
            // Un error de red o un 5xx no la termina: se puede reintentar.
            const status = error.response?.status
            if (status === 400 || status === 401 || status === 403) endSession("expired")
            throw error
        })

    inFlight = attempt.finally(() => {
        inFlight = null
    })
    return inFlight
}

// Antes de usar el JWT: si está por vencer (o falta) se renueva
export const ensureFreshToken = async () => {
    if (getRefreshToken() && expiresSoon()) await refreshSession()
}
