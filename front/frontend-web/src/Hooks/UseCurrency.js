import { useSyncExternalStore } from "react"
import { getMainCurrency, subscribeMainCurrency } from "../Utils/CurrencyStore"

// La moneda principal del usuario; la pantalla se vuelve a pintar si cambia (se cambia en Ajustes)
const useMainCurrency = () => useSyncExternalStore(subscribeMainCurrency, getMainCurrency, getMainCurrency)

export default useMainCurrency
