import { storage } from "../Platform/storage"
import { setMainCurrency } from "./CurrencyStore"

const ACCESS_KEY = "token" // misma clave de antes: las sesiones ya abiertas siguen valiendo
const REFRESH_KEY = "refreshToken"
const EMAIL_CLAIM = "http://schemas.xmlsoap.org/ws/2005/07/identity/claims/emailaddress"

// Copia en memoria de la sesión: se lee de forma síncrona (guards, render) y se persiste en el almacenamiento
// de la plataforma. Hay que llamar a initAuth() antes de mostrar la app.
let session = { accessToken: null, refreshToken: null }

const decodePayload = (token) => {
    try {
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
        const json = decodeURIComponent(
            atob(base64)
                .split("")
                .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
                .join(""),
        )
        return JSON.parse(json)
    } catch {
        return null
    }
}

const persist = (key, value) => {
    const operation = value ? storage.setItem(key, value) : storage.removeItem(key)
    operation.catch(() => {})
}

// La moneda principal viaja dentro del JWT (claim "Currency"): se lee de ahí al abrir y cada vez que cambia la sesión, antes de
// que se pinte ningún monto. Los tokens anteriores a las monedas no la traen: eran cuentas en soles (el almacén usa soles).
const syncCurrency = () => setMainCurrency(decodePayload(session.accessToken ?? "")?.Currency)

export const initAuth = async () => {
    const [accessToken, refreshToken] = await Promise.all([storage.getItem(ACCESS_KEY), storage.getItem(REFRESH_KEY)])
    session = { accessToken, refreshToken }
    syncCurrency()
}

export const getToken = () => session.accessToken

export const getRefreshToken = () => session.refreshToken

export const saveSession = ({ token, refreshToken }) => {
    session = {
        accessToken: token ?? session.accessToken,
        refreshToken: refreshToken ?? session.refreshToken,
    }
    persist(ACCESS_KEY, session.accessToken)
    persist(REFRESH_KEY, session.refreshToken)
    syncCurrency()
}

export const clearSession = () => {
    session = { accessToken: null, refreshToken: null }
    persist(ACCESS_KEY, null)
    persist(REFRESH_KEY, null)
    syncCurrency()
}

// Cuándo vence el JWT actual, en milisegundos (null si no hay o está dañado)
export const getTokenExpiry = () => {
    const exp = decodePayload(session.accessToken ?? "")?.exp
    return exp ? exp * 1000 : null
}

// Hay sesión: o un refresh token (aunque el JWT haya vencido, se puede renovar) o un JWT vigente.
export const isAuthenticated = () => {
    if (session.refreshToken) return true

    const token = session.accessToken
    if (!token) return false

    const payload = decodePayload(token)
    const expired = payload?.exp && payload.exp * 1000 <= Date.now()
    if (!payload || expired) {
        clearSession()
        return false
    }
    return true
}

export const getUser = () => {
    const payload = decodePayload(session.accessToken ?? "")
    if (!payload) return null
    return {
        fullName: payload.FullName ?? "",
        email: payload.email ?? payload[EMAIL_CLAIM] ?? "",
        currency: payload.Currency ?? "PEN",
    }
}
