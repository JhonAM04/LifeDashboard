// Formato de montos, porcentajes y fechas escrito a mano, sin Intl: así se ve igual en el navegador y en React
// Native (el motor Hermes no implementa todas las opciones de Intl, como la notación compacta).
import { decimalsOf, symbolOf } from "./Currencies"
import { getMainCurrency } from "./CurrencyStore"

const NBSP = " " // espacio que no se parte: el símbolo y el monto no quedan en líneas distintas
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"]

const isNegative = (value) => value < 0 || Object.is(value, -0)

const group = (integer) => integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",")

// 1234.5, 2 decimales -> "1,234.50"
const fixed = (abs, decimals) => {
    const [integer, fraction] = abs.toFixed(decimals).split(".")
    return group(integer) + (fraction ? `.${fraction}` : "")
}

const money = (value, decimals, currency) => `${isNegative(value) ? "-" : ""}${symbolOf(currency)}${NBSP}${fixed(Math.abs(value), decimals)}`

// Todos los formatos de monto usan, si no se les dice otra, la moneda principal del usuario (la de su cuenta); para un monto en otra
// moneda (el original de un gasto en dólares) se pasa su código: formatMoney(10, "USD") -> "US$ 10.00".

// Monto sin centavos (resúmenes): S/ 2,557,000
export const formatCurrency = (value, currency = getMainCurrency()) => money(value, 0, currency)

// Monto con centavos (finanzas): S/ 1,234.50. Las monedas que no usan centavos (yen, peso chileno...) salen sin decimales.
export const formatMoney = (value, currency = getMainCurrency()) => money(value, decimalsOf(currency), currency)

// from: desde qué monto se usa la unidad · size: entre cuánto se divide para mostrarlo
const COMPACT_UNITS = [
    { from: 1e12, size: 1e12, suffix: `${NBSP}B` },
    { from: 1e10, size: 1e9, suffix: `${NBSP}MRD` },
    { from: 1e6, size: 1e6, suffix: `${NBSP}M` },
    { from: 1e3, size: 1e3, suffix: `${NBSP}K` },
]

// Redondea a un decimal alejándose del cero (-0.05 -> -0.1), como hace Intl
const roundTenth = (n) => (Math.sign(n) * Math.round(Math.abs(n) * 10)) / 10

// Monto abreviado para ejes de gráficos: S/ 4.2 K
export const formatCompactCurrency = (value, currency = getMainCurrency()) => {
    const abs = Math.abs(value)
    let unit = COMPACT_UNITS.findIndex(({ from }) => abs >= from) // -1: menos de 1000, sin sufijo
    const size = unit === -1 ? 1 : COMPACT_UNITS[unit].size
    let rounded = roundTenth(abs / size)

    // 999.96 K se redondea a 1000 K: si con eso ya alcanza la unidad siguiente, se pasa a ella
    const next = unit === 0 ? null : unit === -1 ? COMPACT_UNITS.length - 1 : unit - 1
    if (next !== null && rounded * size >= COMPACT_UNITS[next].from) {
        unit = next
        rounded = roundTenth(abs / COMPACT_UNITS[next].size)
    }

    const suffix = unit === -1 ? "" : COMPACT_UNITS[unit].suffix
    return `${isNegative(value) ? "-" : ""}${symbolOf(currency)}${NBSP}${rounded}${suffix}`
}

// Variación porcentual con signo: 48.9 -> "+48,9 %". El cero (también el que sale de redondear) va sin signo.
export const formatDelta = (percent) => {
    const rounded = roundTenth(percent)
    const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : ""
    return `${sign}${String(Math.abs(rounded)).replace(".", ",")}${NBSP}%`
}

const dateLabel = (year, monthIndex, day) => `${day} ${MONTHS[monthIndex]} ${year}`

// "2026-10-25" -> "25 oct 2026" (es un día de calendario: no se convierte de zona horaria)
export const formatDate = (iso) => {
    const [year, month, day] = iso.slice(0, 10).split("-").map(Number)
    return dateLabel(year, month - 1, day)
}

// Fecha de un instante (ej. cuándo se finalizó una tarea), en la zona horaria del usuario
export const formatInstant = (iso) => {
    const date = new Date(iso)
    return dateLabel(date.getFullYear(), date.getMonth(), date.getDate())
}
