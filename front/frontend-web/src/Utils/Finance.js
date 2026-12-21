import { dateFromApi } from "./Dates"
import { formatMoney } from "./Format"

// IGV peruano (18 %) incluido en el monto bruto, igual que en el backend.
const IGV_RATE = 0.18

// Evento global: algo cambió en las finanzas fuera de la pantalla de Finanzas (ej. se confirmó un ingreso).
export const FINANCE_UPDATED_EVENT = "finance:updated"

const round2 = (value) => Math.round(value * 100) / 100

export const calcIgv = (gross) => round2((gross * IGV_RATE) / (1 + IGV_RATE))

// Reparto de un ingreso entre ahorro y saldo disponible según el porcentaje de ahorro.
export const splitIncome = (total, percentage) => {
    const savings = round2(total * (percentage / 100))
    return { savings, spendable: round2(total - savings) }
}

// Texto de un input numérico -> monto con 2 decimales (NaN si no es válido)
export const toAmount = (text) => round2(parseFloat(text))

// Lo que se le dice al usuario antes de eliminar un ingreso, según lo que pase con su saldo
export const incomeDeleteMessage = (income) => {
    const base = `¿Eliminar el ingreso "${income.description}" (${formatMoney(income.totalAmount)})?`
    if (income.isImported) return `${base} Viene de un estado de cuenta importado, así que tu saldo no cambia.`
    if (!income.isReceived) return `${base} Todavía no lo recibías, así que tu saldo no cambia.`
    const parts = [`${formatMoney(income.spendableAmount)} de tu saldo disponible`]
    if (income.savingsAmount > 0) parts.push(`${formatMoney(income.savingsAmount)} de tu ahorro`)
    return `${base} Se restarán ${parts.join(" y ")}.`
}

export const normalizeIncome = (income) => ({ ...income, incomeDate: dateFromApi(income.incomeDate) })

export const normalizeExpense = (expense) => ({ ...expense, expenseDate: dateFromApi(expense.expenseDate) })


export const normalizeSubscription = (subscription) => ({ ...subscription, nextDueDate: dateFromApi(subscription.nextDueDate) })

// Estado de una suscripción (lo calcula el servidor): programada, por confirmar (manual), sin saldo (automática) o pausada.
export const SUBSCRIPTION_STATUS = {
    scheduled: { label: "Programada", tone: "neutral" },
    due: { label: "Por confirmar", tone: "warning" },
    insufficient: { label: "Sin saldo", tone: "danger" },
    paused: { label: "Pausada", tone: "muted" },
    completed: { label: "Pagada", tone: "success" },
}

export const chargeDayText = (dayOfMonth) => `Todos los ${dayOfMonth} de cada mes`

// Lo que cuestan al mes las suscripciones activas, en la moneda principal (las compras a cuotas se cuentan aparte). Una suscripción en
// otra moneda cuenta con lo que vale hoy; si hoy no hay tipo de cambio para su moneda (mainAmount null) no se suma.
export const monthlySubscriptionCost = (subscriptions) =>
    round2(subscriptions.filter((s) => s.isActive && s.totalInstallments == null).reduce((sum, s) => sum + (s.mainAmount ?? 0), 0))

// El monto de lo que se acaba de registrar, como lo escribió el usuario (en su moneda): para los avisos "Gasto registrado · US$ 10.00"
export const typedAmountText = (amount, currency) => formatMoney(amount, currency ?? undefined)
