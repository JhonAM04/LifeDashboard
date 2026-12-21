// Las fechas "de calendario" (vencimientos, gastos, ingresos) son un día, no un instante:
// se envían como medianoche UTC (las columnas son timestamptz) y se leen sin conversión de zona.
export const dateToApi = (date) => (date ? `${date}T00:00:00Z` : null)

export const dateFromApi = (iso) => (iso ? iso.slice(0, 10) : null)

const pad = (n) => String(n).padStart(2, "0")
const toDateString = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Hoy y mañana en la zona horaria del usuario, como "YYYY-MM-DD"
export const todayString = () => toDateString(new Date())

export const tomorrowString = () => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return toDateString(d)
}
