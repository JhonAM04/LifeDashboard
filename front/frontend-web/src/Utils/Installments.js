// Compras a cuotas con cuota fija (el sistema de los bancos y las tiendas), compartido con la app móvil.
// Es una copia de las fórmulas del servidor (Back/lifeDashboard/features/Finance/Installments.cs): el formulario las usa para
// mostrar el resultado en vivo y el servidor las vuelve a calcular al guardar. Si se cambia una, hay que cambiar la otra.
import { daysInMonth, parseDate, shiftMonth } from "./Calendar"
import { toAmount } from "./Finance"

export const INSTALLMENTS_MIN = 2
export const INSTALLMENTS_MAX = 120

// Tasa mensual máxima que se acepta (100 % al mes): más allá casi seguro es un error al escribir los montos
const MAX_MONTHLY_RATE = 1

const round2 = (value) => Math.round(value * 100) / 100

// El monto de cada cuota se redondea a céntimos: n cuotas pueden diferir del precio hasta medio céntimo cada una
const slack = (count) => count * 0.005

export const monthlyFromAnnual = (annualRate) => Math.pow(1 + annualRate, 1 / 12) - 1

export const annualFromMonthly = (monthlyRate) => Math.pow(1 + monthlyRate, 12) - 1

// Cuota fija que paga `principal` en `count` meses con esa TEA (en porcentaje: 30 = 30 %). 0 % = el precio entre las cuotas.
export const paymentFor = ({ principal, annualPercent, count }) => {
    const monthly = monthlyFromAnnual(annualPercent / 100)
    if (monthly <= 0) return round2(principal / count)
    return round2((principal * monthly) / (1 - Math.pow(1 + monthly, -count)))
}

// Tasa mensual con la que `count` cuotas de `payment` pagan exactamente `principal`.
// 0 si no hay interés. null si los datos no cuadran: el precio no puede ser mayor al total de las cuotas ni la tasa pasar del tope.
export const impliedMonthlyRate = ({ principal, payment, count }) => {
    const total = payment * count
    if (principal > total + slack(count)) return null
    if (total - principal <= slack(count)) return 0

    const presentValue = (i) => (payment * (1 - Math.pow(1 + i, -count))) / i
    let lo = 0
    let hi = MAX_MONTHLY_RATE
    if (presentValue(hi) > principal) return null

    for (let step = 0; step < 200; step++) {
        const mid = (lo + hi) / 2
        if (presentValue(mid) > principal) lo = mid
        else hi = mid
    }
    return (lo + hi) / 2
}

// Capital que aún se debe después de pagar `paid` cuotas
export const balanceAfter = ({ principal, payment, monthlyRate, paid }) => {
    if (paid <= 0) return principal
    if (monthlyRate <= 0) return Math.max(principal - payment * paid, 0)
    const growth = Math.pow(1 + monthlyRate, paid)
    return Math.max(round2(principal * growth - (payment * (growth - 1)) / monthlyRate), 0)
}

// Resumen de un plan. principal = precio al contado (null si no se sabe: entonces no se conoce el interés).
// Devuelve { totalToPay, remainingDebt, totalInterest, remainingInterest, annualRatePercent, valid }:
// los tres últimos son null si no hay precio; valid es false si el precio no cuadra con las cuotas.
export const summarizePlan = ({ payment, count, done = 0, principal = null }) => {
    const remaining = Math.max(count - done, 0)
    const result = {
        totalToPay: round2(payment * count),
        remainingDebt: round2(payment * remaining),
        totalInterest: null,
        remainingInterest: null,
        annualRatePercent: null,
        valid: true,
    }
    if (principal == null) return result

    const monthly = impliedMonthlyRate({ principal, payment, count })
    if (monthly == null) return { ...result, valid: false }

    if (monthly === 0) return { ...result, totalInterest: 0, remainingInterest: 0, annualRatePercent: 0 }

    return {
        ...result,
        totalInterest: Math.max(round2(payment * count - principal), 0),
        remainingInterest: Math.max(round2(result.remainingDebt - balanceAfter({ principal, payment, monthlyRate: monthly, paid: done })), 0),
        annualRatePercent: round2(annualFromMonthly(monthly) * 100),
    }
}

// Fecha de la última cuota: la próxima (nextDue, "YYYY-MM-DD") más `remaining - 1` meses, cobrando siempre el mismo día
// (en los meses cortos, el último).
export const lastInstallmentDate = (nextDue, remaining) => {
    const first = parseDate(nextDue)
    const target = shiftMonth({ year: first.year, month: first.month }, Math.max(remaining - 1, 0))
    const day = Math.min(first.day, daysInMonth(target.year, target.month))
    return `${target.year}-${String(target.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

// "Cuota 3 de 12": la cuota que viene (las pagadas no cuentan)
export const nextInstallmentText = (plan) => `Cuota ${Math.min(plan.installmentsDone + 1, plan.totalInstallments)} de ${plan.totalInstallments}`

export const isInstallmentPlan = (subscription) => subscription.totalInstallments != null

// --- Formulario de una compra a cuotas ---

const MAX_TEA_PERCENT = 500

// Convierte lo que el usuario escribió en el formulario (todo como texto) en el plan que se mostrará y se enviará.
// form: { mode: "price" | "payment", price, payment, count, paid, tea }
//   mode "price":   conoce el precio total (y, si hay interés, la TEA): la cuota se calcula.
//   mode "payment": conoce lo que paga cada mes; el precio al contado es opcional (sirve para calcular el interés).
// Devuelve { ready, error, payment, principal, count, paid, summary }. ready = se puede guardar; error = qué corregir
// (null mientras solo falta completar campos). summary viene de summarizePlan cuando hay cuota y número de cuotas.
export const planFromForm = ({ mode, price, payment, count, paid, tea }) => {
    const plan = { ready: false, error: null, payment: null, principal: null, count: null, paid: 0, summary: null }

    const countValue = /^\d+$/.test(count.trim()) ? Number(count) : NaN
    if (count.trim() !== "" && !(countValue >= INSTALLMENTS_MIN && countValue <= INSTALLMENTS_MAX)) {
        return { ...plan, error: `El número de cuotas debe estar entre ${INSTALLMENTS_MIN} y ${INSTALLMENTS_MAX}.` }
    }

    const paidText = paid.trim()
    const paidValue = paidText === "" ? 0 : /^\d+$/.test(paidText) ? Number(paidText) : NaN
    if (Number.isNaN(paidValue) || (Number.isFinite(countValue) && paidValue >= countValue)) {
        return { ...plan, error: "Las cuotas ya pagadas deben ser menos que el total." }
    }

    const priceValue = price.trim() === "" ? null : toAmount(price)
    if (priceValue != null && !(priceValue > 0)) return { ...plan, error: "El precio debe ser mayor a cero." }

    let paymentValue = null
    if (mode === "price") {
        const teaValue = tea.trim() === "" ? 0 : parseFloat(tea)
        if (!(teaValue >= 0 && teaValue <= MAX_TEA_PERCENT)) return { ...plan, error: `La TEA debe estar entre 0 y ${MAX_TEA_PERCENT} %.` }
        if (priceValue != null && Number.isFinite(countValue)) paymentValue = paymentFor({ principal: priceValue, annualPercent: teaValue, count: countValue })
    } else if (payment.trim() !== "") {
        paymentValue = toAmount(payment)
        if (!(paymentValue > 0)) return { ...plan, error: "La cuota debe ser mayor a cero." }
    }

    const complete = paymentValue != null && paymentValue > 0 && Number.isFinite(countValue)
    if (!complete) return { ...plan, paid: paidValue, principal: priceValue, count: Number.isFinite(countValue) ? countValue : null }

    const summary = summarizePlan({ payment: paymentValue, count: countValue, done: paidValue, principal: priceValue })
    const base = { ...plan, payment: paymentValue, principal: priceValue, count: countValue, paid: paidValue, summary }
    if (!summary.valid) {
        return { ...base, error: "El precio al contado no puede ser mayor al total de las cuotas ni el interés pasar del 100 % al mes." }
    }
    return { ...base, ready: true }
}

// El gasto de una cuota pagada lleva su número al final de la descripción ("Laptop (cuota 3/12)"): así se reconoce
// entre los gastos que vienen de una suscripción.
export const isInstallmentExpense = (expense) => expense.subscriptionId != null && /\(cuota \d+\/\d+\)$/.test(expense.description)
