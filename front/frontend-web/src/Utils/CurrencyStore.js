// La moneda principal del usuario, fuera de React: formatMoney la lee en cualquier parte (listas, mensajes, gráficos) sin pasarla de
// componente en componente. La carga Auth.js al abrir y al renovar la sesión (viaja dentro del token) y se cambia al guardar la
// moneda en Ajustes. Compartido con la app móvil.
import { DEFAULT_CURRENCY, isCurrency } from "./Currencies"

let main = DEFAULT_CURRENCY
const listeners = new Set()

export const getMainCurrency = () => main

// Una moneda desconocida (token viejo, dato dañado) deja la de siempre: soles
export const setMainCurrency = (code) => {
    const next = isCurrency(code) ? code : DEFAULT_CURRENCY
    if (next === main) return
    main = next
    listeners.forEach((listener) => listener())
}

export const subscribeMainCurrency = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}
