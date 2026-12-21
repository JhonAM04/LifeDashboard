// Tipos de cambio en el cliente, compartido con la app móvil. El servidor manda cuántas unidades de cada moneda vale 1 dólar
// (GET /api/currency/rates) y de ahí sale el cambio entre cualquier par. Esto sirve solo para la vista previa de lo que se está
// escribiendo: al guardar, el servidor vuelve a convertir y lo que él guarda es lo que vale.
import { symbolOf } from "./Currencies"

const NBSP = " "

// Cuántas unidades de `to` vale 1 de `from`. null si falta alguna de las dos monedas en la tabla.
/** @param {Record<string, number> | null | undefined} rates @param {string} from @param {string} to @returns {number | null} */
export const rateBetween = (rates, from, to) => {
    if (from === to) return 1
    const perUsdFrom = rates?.[from]
    const perUsdTo = rates?.[to]
    return perUsdFrom > 0 && perUsdTo > 0 ? perUsdTo / perUsdFrom : null
}

// Monto convertido con 2 decimales, con aritmética entera exacta como el decimal del servidor (la coma flotante falla por un centavo
// en cifras grandes o en los medios: 10.005 * 100 da 1000.4999999999999). El monto se toma en centavos y el tipo de cambio con 8
// decimales; el medio centavo se redondea hacia arriba.
export const convertAmount = (amount, rate) => {
    const cents = BigInt(Math.round(amount * 100))
    const scaled = BigInt(Math.round(rate * 1e8))
    return Number((cents * scaled + 50000000n) / 100000000n) / 100
}

// El tipo de cambio con los decimales que hacen falta para que se lea: 3.4400 · 0.02293 · 0.003621 · 4,000.00
// (de un cambio menor a 1 se muestran 4 cifras significativas)
export const formatRate = (rate) => {
    const text = rate >= 100 ? rate.toFixed(2) : rate >= 1 ? rate.toFixed(4) : rate.toPrecision(4)
    return text.replace(/^(\d+)/, (integer) => integer.replace(/\B(?=(\d{3})+(?!\d))/g, ","))
}

// "1 US$ = S/ 3.4400"
export const rateText = (from, to, rate) => `1${NBSP}${symbolOf(from)} = ${symbolOf(to)}${NBSP}${formatRate(rate)}`

// El texto de un input de tipo de cambio -> número (NaN si no sirve; acepta coma decimal)
export const parseRate = (text) => {
    const value = Number(String(text).trim().replace(",", "."))
    return Number.isFinite(value) && value > 0 ? value : NaN
}
