const SHORT_NAMES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
const NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

// month: 1-12
export const monthShort = (month) => SHORT_NAMES[month - 1]

export const monthName = (month) => NAMES[month - 1]

export const previousMonth = (month) => (month === 1 ? 12 : month - 1)
