import { useState } from "react"
import { convertAmount, parseRate } from "../Utils/Rates"
import useMainCurrency from "./UseCurrency"
import useExchangeRates from "./UseExchangeRates"

// El estado de un monto que se puede escribir en otra moneda: la moneda elegida, el tipo de cambio que el usuario escribió (texto;
// vacío = el de hoy) y lo que se deduce de eso. Lo usan los formularios de gasto, ingreso y confirmación de ingreso, en web y móvil.
//   initial: { currency, rate } con lo que ya tenía el registro al editarlo (la moneda principal si falta)
//   amount: el monto escrito, en la moneda elegida (NaN mientras no sea un número)
// Devuelve: currency, setCurrency, rate, setRate, foreign (la moneda no es la principal), auto (el cambio de hoy o null), effectiveRate
// (el que se usará: el escrito o el de hoy), converted (el monto en la moneda principal, estimado), ready (hay con qué convertir)
// payload() con lo que se manda al servidor: { currency, exchangeRate } (null cuando es la moneda principal o se usa el de hoy), y
// ratesInfo / ratesStatus (la fecha y la fuente de los tipos de cambio, y si se están cargando o fallaron).
/** @param {{ initial?: { currency?: string, rate?: number | string | null }, amount: number }} args */
const useMoneyField = ({ initial, amount }) => {
    const main = useMainCurrency()
    const { rateFor, data: ratesInfo, status: ratesStatus } = useExchangeRates()
    const [currency, setCurrency] = useState(initial?.currency ?? main)
    const [rate, setRate] = useState(initial?.rate ? String(initial.rate) : "")

    const foreign = currency !== main
    const auto = foreign ? rateFor(currency, main) : null
    const typed = rate.trim() === "" ? null : parseRate(rate)
    const rateInvalid = foreign && typed !== null && Number.isNaN(typed)
    const effectiveRate = !foreign ? 1 : typed !== null ? (Number.isNaN(typed) ? null : typed) : auto
    const converted = !foreign ? amount : effectiveRate && Number.isFinite(amount) && amount > 0 ? convertAmount(amount, effectiveRate) : NaN
    const ready = !foreign || (effectiveRate != null && !rateInvalid)

    // Al cambiar de moneda el tipo de cambio escrito deja de valer
    const changeCurrency = (next) => {
        setCurrency(next)
        setRate("")
    }

    const payload = () => ({
        currency: foreign ? currency : null,
        exchangeRate: foreign && typed !== null && !Number.isNaN(typed) ? typed : null,
    })

    return {
        main,
        currency,
        setCurrency: changeCurrency,
        rate,
        setRate,
        foreign,
        auto,
        effectiveRate,
        rateInvalid,
        converted,
        ready,
        payload,
        ratesInfo,
        ratesStatus,
    }
}

export default useMoneyField
