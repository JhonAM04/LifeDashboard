// Calculadora "¿Me alcanza?", compartida con la app móvil. Todo se calcula en el cliente con lo que ya hay en la cuenta (billetera,
// ingresos por recibir, suscripciones y cuotas) más unos escenarios inventados que NO se guardan en ningún lado. Los montos están
// en la moneda principal del usuario.
//
// El mes 0 es el actual (su "fin de mes" es el primer resultado) y del 1 en adelante los siguientes. En cada mes:
//   saldo del mes = saldo del mes anterior + ingresos − gastos
// "antes" es solo lo que ya existe; "después" suma además los escenarios activos.
import { capitalize, dateKey, daysInMonth, MONTH_NAMES, MONTH_SHORT, monthKey, parseDate, shiftMonth, subscriptionOccurrences } from "./Calendar"
import { toAmount } from "./Finance"
import { formatMoney } from "./Format"
import { planFromForm } from "./Installments"

// Cuántos meses después del actual se proyectan
export const HORIZONS = [3, 6]
export const DEFAULT_HORIZON = 3

// Un escenario puede empezar hasta dentro de tantos meses
export const MAX_START_MONTH = 6

// Mismo tope que el servidor para un monto
const MAX_AMOUNT = 1e12

// Cuántos meses completos de historial se promedian para el ritmo habitual
const HISTORY_MONTHS = 3

const round2 = (value) => Math.round(value * 100) / 100

const monthIndexOf = (iso) => {
    const { year, month } = parseDate(iso)
    return year * 12 + month
}

// A cuántos meses del actual cae una fecha. Lo atrasado (un cobro vencido, un ingreso sin confirmar) cuenta en el mes 0.
const offsetOf = (date, today) => Math.max(monthIndexOf(date) - monthIndexOf(today), 0)

export const SCENARIO_TYPES = {
    oneOff: { label: "Gasto único", icon: "receipt", help: "Algo que pagas una sola vez" },
    monthlyExpense: { label: "Gasto mensual nuevo", icon: "repeat", help: "Algo que pagarías todos los meses" },
    income: { label: "Ingreso nuevo", icon: "trendUp", help: "Dinero extra, una vez o cada mes" },
    installments: { label: "Compra a cuotas", icon: "wallet", help: "Una compra que pagas en cuotas, con o sin interés" },
}

export const SCENARIO_ORDER = ["oneOff", "monthlyExpense", "income", "installments"]

let lastId = 0

// Un escenario recién creado: todo lo que el usuario escribe va como texto, igual que en los formularios.
//   amount: el monto (en las compras a cuotas, el precio) · month: dentro de cuántos meses empieza ("0" = este mes)
//   repeat: "once" | "monthly" (solo ingresos) · count y tea: cuotas e interés anual (solo compras a cuotas)
export const newScenario = (type) => ({ id: `scenario-${++lastId}`, type, enabled: true, amount: "", month: "0", repeat: "once", count: "", tea: "" })

// Los meses desde el actual, con sus nombres: [{ offset, year, month, key, label, short, long }]
export const budgetMonths = (today, count) => {
    const now = parseDate(today)
    return Array.from({ length: count + 1 }, (_, offset) => {
        const { year, month } = shiftMonth(now, offset)
        return {
            offset,
            year,
            month,
            key: monthKey(year, month),
            label: capitalize(MONTH_NAMES[month]),
            short: MONTH_SHORT[month],
            long: year === now.year ? capitalize(MONTH_NAMES[month]) : `${capitalize(MONTH_NAMES[month])} ${year}`,
        }
    })
}

// Las opciones de "desde cuándo": value es el desplazamiento en meses (texto), label el nombre largo y short el corto
export const monthChoices = (today) =>
    budgetMonths(today, MAX_START_MONTH).map((m) => ({
        value: String(m.offset),
        label: m.offset === 0 ? `Este mes (${m.label.toLowerCase()})` : m.long,
        short: m.offset === 0 ? "Este mes" : m.year === parseDate(today).year ? m.short : `${m.short} ${m.year}`,
    }))

// --- Lo que ya está programado ---

// Ingresos por recibir (los que no se han confirmado). Con los ahorros fuera solo cuenta la parte que va al saldo disponible.
// Devuelve [{ offset, date, title, amount, late }]
export const scheduledIncomeItems = (incomes, today, horizon, includeSavings) =>
    incomes
        .filter((income) => !income.isReceived && !income.isImported)
        .map((income) => ({
            offset: offsetOf(income.incomeDate, today),
            date: income.incomeDate,
            title: income.description,
            amount: includeSavings ? income.totalAmount : income.spendableAmount,
            late: income.incomeDate <= today,
        }))
        .filter((item) => item.offset <= horizon && item.amount > 0)

// Número de la cuota que cae en una fecha ("Laptop (cuota 4/12)")
const chargeTitle = (subscription, date) => {
    if (subscription.totalInstallments == null) return subscription.description
    const number = subscription.installmentsDone + 1 + monthIndexOf(date) - monthIndexOf(subscription.nextDueDate)
    return `${subscription.description} (cuota ${number}/${subscription.totalInstallments})`
}

// Cobros de suscripciones y cuotas que vienen. Un cobro atrasado (sin confirmar o sin saldo) sigue debiéndose: cuenta en el mes 0.
// Una suscripción en otra moneda cuenta con lo que vale hoy; si hoy no hay tipo de cambio para su moneda no se puede sumar y se
// avisa (unknown). Devuelve { items: [{ offset, date, title, amount, installment, late }], unknown }
export const scheduledChargeItems = (subscriptions, today, horizon) => {
    const last = shiftMonth(parseDate(today), horizon)
    const to = dateKey(last.year, last.month, daysInMonth(last.year, last.month))
    const items = []
    let unknown = 0

    subscriptions.forEach((subscription) => {
        const from = subscription.nextDueDate < today ? subscription.nextDueDate : today
        const dates = subscriptionOccurrences(subscription, from, to)
        if (dates.length === 0) return
        if (subscription.mainAmount == null) {
            unknown++
            return
        }
        dates.forEach((date) =>
            items.push({
                offset: offsetOf(date, today),
                date,
                title: chargeTitle(subscription, date),
                amount: subscription.mainAmount,
                installment: subscription.totalInstallments != null,
                late: date < today,
            }),
        )
    })

    return { items, unknown }
}

// --- Ritmo habitual ---

// Lo que el usuario suele ingresar y gastar al mes, sacado de sus últimos 3 meses completos (sin contar lo importado de estados de
// cuenta, que es historial y no mueve la billetera, ni los cobros de suscripciones y cuotas, que ya se proyectan aparte).
// Se promedian los meses desde el más antiguo que tenga movimientos. savingsShare es la parte de los ingresos que iba a ahorro.
// expenses: los gastos de esos meses (de cualquier mes: se ignoran los que no caen en ellos).
// Devuelve { months, income, spending, savingsShare }; months = 0 si todavía no hay ningún mes completo con movimientos.
export const habitFromHistory = ({ incomes, expenses, today }) => {
    const now = parseDate(today)
    const keys = Array.from({ length: HISTORY_MONTHS }, (_, i) => {
        const { year, month } = shiftMonth(now, -(i + 1))
        return monthKey(year, month)
    })
    const buckets = Object.fromEntries(keys.map((key) => [key, { income: 0, savings: 0, spending: 0, any: false }]))

    incomes
        .filter((income) => income.isReceived && !income.isImported)
        .forEach((income) => {
            const bucket = buckets[income.incomeDate.slice(0, 7)]
            if (!bucket) return
            bucket.income += income.totalAmount
            bucket.savings += income.savingsAmount
            bucket.any = true
        })

    expenses
        .filter((expense) => !expense.isImported && expense.subscriptionId == null)
        .forEach((expense) => {
            const bucket = buckets[expense.expenseDate.slice(0, 7)]
            if (!bucket) return
            bucket.spending += expense.grossAmount
            bucket.any = true
        })

    // Del mes más reciente hacia atrás hasta el último que tenga movimientos
    let span = 0
    keys.forEach((key, i) => {
        if (buckets[key].any) span = i + 1
    })
    if (span === 0) return { months: 0, income: 0, spending: 0, savingsShare: 0 }

    const used = keys.slice(0, span).map((key) => buckets[key])
    const sum = (field) => used.reduce((total, bucket) => total + bucket[field], 0)
    return {
        months: span,
        income: round2(sum("income") / span),
        spending: round2(sum("spending") / span),
        savingsShare: sum("income") > 0 ? sum("savings") / sum("income") : 0,
    }
}

// --- Escenarios ---

// Convierte lo que el usuario escribió en un escenario en números. Devuelve { ready, error, type, from, amount, repeat, payment,
// count, summary }: ready = se puede contar; error = qué corregir (null mientras solo faltan datos).
export const scenarioPlan = (scenario) => {
    const from = Math.min(Math.max(parseInt(scenario.month, 10) || 0, 0), MAX_START_MONTH)
    const plan = { ready: false, error: null, type: scenario.type, from, amount: null, repeat: scenario.repeat, payment: null, count: null, summary: null }

    const text = scenario.amount.trim()
    if (text === "") return plan
    const amount = toAmount(text)
    if (!(amount > 0)) return { ...plan, error: "El monto debe ser mayor a cero." }
    if (amount > MAX_AMOUNT) return { ...plan, error: "El monto es demasiado grande." }

    if (scenario.type !== "installments") return { ...plan, ready: true, amount }

    const form = planFromForm({ mode: "price", price: scenario.amount, payment: "", count: scenario.count, paid: "", tea: scenario.tea })
    if (form.error) return { ...plan, amount, error: form.error }
    if (!form.ready) return { ...plan, amount }
    return { ...plan, ready: true, amount, payment: form.payment, count: form.count, summary: form.summary }
}

// Lo que entra y sale de la billetera por un escenario en el mes `offset`
export const scenarioFlow = (plan, offset) => {
    const none = { inflow: 0, outflow: 0 }
    if (!plan.ready) return none

    switch (plan.type) {
        case "oneOff":
            return offset === plan.from ? { inflow: 0, outflow: plan.amount } : none
        case "monthlyExpense":
            return offset >= plan.from ? { inflow: 0, outflow: plan.amount } : none
        case "income": {
            const applies = plan.repeat === "monthly" ? offset >= plan.from : offset === plan.from
            return applies ? { inflow: plan.amount, outflow: 0 } : none
        }
        case "installments":
            return offset >= plan.from && offset < plan.from + plan.count ? { inflow: 0, outflow: plan.payment } : none
        default:
            return none
    }
}

// --- Proyección ---

// settings: {
//   today: "YYYY-MM-DD", horizon: meses después del actual,
//   wallet: { spendableBalance, savingsBalance } | null, includeSavings,
//   incomes, subscriptions, includeScheduled (contar lo ya programado),
//   habit: { enabled, income, spending, savingsShare } (números, por mes),
//   scenarios: los escenarios tal como los escribió el usuario
// }
// Devuelve {
//   months: [{ offset, key, label, short, long, before, after, scheduledIn, scheduledOut, habitIn, habitOut, scenarioIn, scenarioOut }],
//   start: { spendable, savings, total },
//   scheduled: { incomes: [...], charges: [...], unknown },   // los de este mes, para mostrarlos
//   scenarios: [{ id, plan, active, now, total }],           // now: efecto en este mes · total: en todos los meses proyectados
//   fixedNext: lo que se paga de suscripciones y cuotas el mes siguiente,
//   summary: { endBefore, endAfter, lowestBefore, lowestAfter, redBefore, redAfter, activeCount }
// }
export const projectBudget = ({ today, horizon, wallet, includeSavings, incomes, subscriptions, includeScheduled, habit, scenarios }) => {
    const months = budgetMonths(today, horizon)
    const now = parseDate(today)

    const spendable = wallet?.spendableBalance ?? 0
    const savings = wallet?.savingsBalance ?? 0
    const start = { spendable, savings, total: round2(spendable + (includeSavings ? savings : 0)) }

    const incomeItems = includeScheduled ? scheduledIncomeItems(incomes, today, horizon, includeSavings) : []
    const charges = includeScheduled ? scheduledChargeItems(subscriptions, today, horizon) : { items: [], unknown: 0 }

    const plans = scenarios.map((scenario) => ({ id: scenario.id, plan: scenarioPlan(scenario), active: scenario.enabled }))
    const counted = plans.filter((p) => p.active && p.plan.ready)

    // Del gasto habitual de este mes solo falta lo de los días que quedan; el ingreso habitual no se suma al mes actual (lo que ya
    // llegó está en la billetera y lo que llegue se programa)
    const remainingShare = (daysInMonth(now.year, now.month) - now.day) / daysInMonth(now.year, now.month)
    const habitIncome = habit.enabled ? habit.income * (includeSavings ? 1 : 1 - habit.savingsShare) : 0

    let before = start.total
    let after = start.total
    const rows = months.map((month) => {
        const scheduledIn = round2(incomeItems.filter((i) => i.offset === month.offset).reduce((sum, i) => sum + i.amount, 0))
        const scheduledOut = round2(charges.items.filter((c) => c.offset === month.offset).reduce((sum, c) => sum + c.amount, 0))
        const habitIn = month.offset >= 1 ? round2(habitIncome) : 0
        const habitOut = habit.enabled ? round2(habit.spending * (month.offset === 0 ? remainingShare : 1)) : 0
        const flows = counted.map((p) => scenarioFlow(p.plan, month.offset))
        const scenarioIn = round2(flows.reduce((sum, f) => sum + f.inflow, 0))
        const scenarioOut = round2(flows.reduce((sum, f) => sum + f.outflow, 0))

        before = round2(before + scheduledIn + habitIn - scheduledOut - habitOut)
        after = round2(after + scheduledIn + habitIn + scenarioIn - scheduledOut - habitOut - scenarioOut)
        return { ...month, before, after, scheduledIn, scheduledOut, habitIn, habitOut, scenarioIn, scenarioOut }
    })

    const lowest = (key) => rows.reduce((low, row) => (row[key] < low[key] ? row : low), rows[0])
    const firstRed = (key) => rows.find((row) => row[key] < 0) ?? null

    return {
        months: rows,
        start,
        scheduled: {
            incomes: incomeItems.filter((i) => i.offset === 0).sort((a, b) => a.date.localeCompare(b.date)),
            charges: charges.items.filter((c) => c.offset === 0).sort((a, b) => a.date.localeCompare(b.date)),
            unknown: charges.unknown,
        },
        scenarios: plans.map((p) => {
            const flows = months.map((month) => scenarioFlow(p.plan, month.offset))
            const net = (flow) => flow.inflow - flow.outflow
            return { ...p, now: round2(net(flows[0])), total: round2(flows.reduce((sum, f) => sum + net(f), 0)) }
        }),
        fixedNext: round2(charges.items.filter((c) => c.offset === 1).reduce((sum, c) => sum + c.amount, 0)),
        summary: {
            endBefore: rows[0].before,
            endAfter: rows[0].after,
            lowestBefore: lowest("before"),
            lowestAfter: lowest("after"),
            redBefore: firstRed("before"),
            redAfter: firstRed("after"),
            activeCount: counted.length,
        },
    }
}

// --- Veredicto ---

const monthPhrase = (row) => (row.offset === 0 ? "a fin de este mes" : `en ${row.label.toLowerCase()}`)

// El mensaje que resume el resultado: { tone: "success" | "danger", icon, title, detail }
export const budgetVerdict = (projection) => {
    const { summary } = projection
    const { activeCount, endBefore, endAfter, redBefore, redAfter, lowestAfter } = summary
    const lowestText = `Tu mes más justo es ${lowestAfter.label.toLowerCase()}, con ${formatMoney(lowestAfter.after)}.`

    if (activeCount === 0) {
        if (!redBefore) {
            return {
                tone: "success",
                icon: "check",
                title: "Vas bien",
                detail: "Con lo que tienes y lo ya programado ningún mes queda en rojo. Agrega un escenario para probar una compra o un gasto.",
            }
        }
        return {
            tone: "danger",
            icon: "alert",
            title: "Vas a quedar en rojo",
            detail: `Aun sin comprar nada nuevo, ${monthPhrase(redBefore)} te faltarían ${formatMoney(-redBefore.before)}.`,
        }
    }

    if (!redAfter) {
        return {
            tone: "success",
            icon: "check",
            title: "Te alcanza",
            detail:
                endAfter === endBefore
                    ? `No cambia lo que te queda a fin de este mes: ${formatMoney(endAfter)}. ${lowestText}`
                    : `A fin de este mes te quedarían ${formatMoney(endAfter)} (antes ${formatMoney(endBefore)}). ${lowestText}`,
        }
    }

    if (redBefore) {
        return {
            tone: "danger",
            icon: "alert",
            title: "Ya estás en rojo",
            detail: `Sin estos escenarios ${monthPhrase(redBefore)} te faltarían ${formatMoney(-redBefore.before)}; con ellos, ${monthPhrase(redAfter)} te faltarían ${formatMoney(-redAfter.after)}.`,
        }
    }

    return {
        tone: "danger",
        icon: "alert",
        title: "Te deja en rojo",
        detail: `${capitalize(monthPhrase(redAfter))} te faltarían ${formatMoney(-redAfter.after)}.${lowestAfter.offset !== redAfter.offset ? ` ${lowestText}` : ""}`,
    }
}

// Lo que se ve debajo de un escenario: qué pesa en el mes y, en una compra a cuotas, cuánto cuesta de verdad.
// habit: { income } (lo que el usuario ingresa al mes, 0 si no se sabe). Devuelve una lista de textos cortos.
export const scenarioNotes = (item, projection, habit) => {
    const { plan } = item
    if (plan.error || !plan.ready) return []

    if (plan.type === "installments" && plan.summary) {
        const { summary } = plan
        const notes = [
            `Cuota de ${formatMoney(plan.payment)} por ${plan.count} meses`,
            `Pagarías ${formatMoney(summary.totalToPay)} en total`,
            summary.totalInterest > 0 ? `Interés total ${formatMoney(summary.totalInterest)} (TEA ${Number(summary.annualRatePercent.toFixed(1))} %)` : "Sin intereses",
        ]
        if (habit.income > 0) notes.push(`Pesa ${Number(((plan.payment / habit.income) * 100).toFixed(1))} % de tus ingresos al mes`)
        if (projection.fixedNext > 0) notes.push(`Tus pagos fijos al mes pasarían de ${formatMoney(projection.fixedNext)} a ${formatMoney(round2(projection.fixedNext + plan.payment))}`)
        return notes
    }

    const sign = (value) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatMoney(Math.abs(value))}`
    const notes = [item.now !== 0 ? `Este mes: ${sign(item.now)}` : "No cambia este mes"]
    if (item.total !== item.now) notes.push(`Hasta ${projection.months[projection.months.length - 1].label.toLowerCase()}: ${sign(item.total)}`)
    return notes
}
