// Lógica del calendario, compartida con la app móvil: arma la cuadrícula del mes y reúne en cada día lo que pasa ese día
// (tareas por vencimiento, gastos, ingresos y cobros de suscripciones). Las fechas son "YYYY-MM-DD": un día, no un instante.
// Los meses van de 0 a 11, como en Date.

// Cada tipo de movimiento tiene su color (validados sobre la superficie de vidrio, también entre sí para daltonismo).
// El orden es el de las rayitas dentro de cada día.
export const KIND_ORDER = ["taskHigh", "taskMedium", "taskLow", "expense", "income", "subscription", "cardClosing", "cardDue"]

export const KINDS = {
    taskHigh: { label: "Prioridad alta", color: "#c64817" },
    taskMedium: { label: "Prioridad media", color: "#b68e06" },
    taskLow: { label: "Prioridad baja", color: "#0292ea" },
    expense: { label: "Gastos", color: "#d53bba" },
    income: { label: "Ingresos", color: "#0aa584" },
    subscription: { label: "Suscripciones y cuotas", color: "#6e53fc" },
    cardClosing: { label: "Cierre de tarjeta", color: "#06b6d4" },
    cardDue: { label: "Pago de tarjeta", color: "#f43f5e" },
}

// Nombre de cada tipo de evento cuando se muestra uno solo (la leyenda usa KINDS.label).
export const KIND_TITLES = {
    taskHigh: "Tarea · prioridad alta",
    taskMedium: "Tarea · prioridad media",
    taskLow: "Tarea · prioridad baja",
    expense: "Gasto",
    income: "Ingreso",
    subscription: "Suscripción o cuota",
    cardClosing: "Cierre de tarjeta de crédito",
    cardDue: "Último día de pago de tarjeta",
}

const TASK_KIND = { 2: "taskHigh", 1: "taskMedium", 0: "taskLow" }

export const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
export const MONTH_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
export const WEEKDAYS_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
const WEEKDAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]

const pad = (n) => String(n).padStart(2, "0")

export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

export const dateKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`

export const monthKey = (year, month) => `${year}-${pad(month + 1)}`

export const parseDate = (iso) => {
    const [year, month, day] = iso.slice(0, 10).split("-").map(Number)
    return { year, month: month - 1, day }
}

export const daysInMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

// Lunes = 0 ... domingo = 6 (se calcula en UTC para que la zona horaria no mueva el día)
const weekdayIndex = (year, month, day) => (new Date(Date.UTC(year, month, day)).getUTCDay() + 6) % 7

export const shiftMonth = ({ year, month }, delta) => {
    const total = year * 12 + month + delta
    return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 }
}

// Rango navegable: evita años absurdos (y los años 0 a 99, que Date interpreta como 1900 a 1999).
export const MIN_YEAR = 2000
export const MAX_YEAR = 2100

export const clampMonth = ({ year, month }) =>
    year < MIN_YEAR ? { year: MIN_YEAR, month: 0 } : year > MAX_YEAR ? { year: MAX_YEAR, month: 11 } : { year, month }

export const monthTitle = ({ year, month }) => `${capitalize(MONTH_NAMES[month])} ${year}`

// "Lunes 5 de octubre de 2026"
export const longDate = (iso) => {
    const { year, month, day } = parseDate(iso)
    return capitalize(`${WEEKDAY_NAMES[weekdayIndex(year, month, day)]} ${day} de ${MONTH_NAMES[month]} de ${year}`)
}

// Siempre 6 semanas (42 días) empezando en lunes: la altura del calendario no cambia de un mes a otro.
export const buildMonthGrid = (year, month) => {
    const lead = weekdayIndex(year, month, 1)
    return Array.from({ length: 42 }, (_, i) => {
        const d = new Date(Date.UTC(year, month, 1 - lead + i))
        return {
            date: dateKey(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
            day: d.getUTCDate(),
            inMonth: d.getUTCMonth() === month,
        }
    })
}

// Mes de una fecha "YYYY-MM-DD" como número (año * 12 + mes), para comparar y restar meses
const monthIndex = (iso) => {
    const { year, month } = parseDate(iso)
    return year * 12 + month
}

// Fechas en las que cae el cobro de una suscripción dentro de [from, to]. Se cobra todos los meses el mismo día (en meses
// cortos, el último), desde su próximo vencimiento: lo anterior ya se cobró (y es un gasto) o se omitió.
// Una compra a cuotas solo cobra las que le faltan (totalInstallments - installmentsDone).
export const subscriptionOccurrences = (subscription, from, to) => {
    if (!subscription.isActive) return []
    const start = parseDate(from)
    const end = parseDate(to)
    const last = end.year * 12 + end.month
    const lastOwed = subscription.totalInstallments != null
        ? monthIndex(subscription.nextDueDate) + subscription.totalInstallments - subscription.installmentsDone - 1
        : Infinity
    const dates = []
    let cursor = { year: start.year, month: start.month }

    while (cursor.year * 12 + cursor.month <= Math.min(last, lastOwed)) {
        const day = Math.min(subscription.dayOfMonth, daysInMonth(cursor.year, cursor.month))
        const date = dateKey(cursor.year, cursor.month, day)
        if (date >= from && date <= to && date >= subscription.nextDueDate) dates.push(date)
        cursor = shiftMonth(cursor, 1)
    }
    return dates
}

// --- Eventos ---
// { id, type, kind, date, title, detail, note, amount, status: { label, tone } | null, done, received }

const taskEvent = (task, today) => ({
    id: `task-${task.id}`,
    type: "task",
    kind: TASK_KIND[task.priority] ?? "taskMedium",
    date: task.dueDate,
    title: task.title,
    detail: "",
    note: task.description || "",
    amount: null,
    status: task.isCompleted
        ? { label: "Finalizada", tone: "success" }
        : task.dueDate < today
            ? { label: "Vencida", tone: "danger" }
            : { label: "Pendiente", tone: "neutral" },
    done: task.isCompleted,
})

// El cobro de una suscripción ya registrado es un gasto, pero se pinta como suscripción (y se cuenta una sola vez).
const expenseEvent = (expense) => {
    const fromSubscription = expense.subscriptionId != null
    return {
        id: `expense-${expense.id}`,
        type: "expense",
        kind: fromSubscription ? "subscription" : "expense",
        // Las cuotas pagadas quedan como gasto de una suscripción, con su número en la descripción
        installment: fromSubscription && /\(cuota \d+\/\d+\)$/.test(expense.description),
        date: expense.expenseDate,
        title: expense.description,
        detail: expense.categoryName,
        note: "",
        amount: expense.grossAmount,
        status: fromSubscription ? { label: "Cobrada", tone: "success" } : null,
        done: false,
    }
}

const incomeEvent = (income, today) => ({
    id: `income-${income.id}`,
    type: "income",
    kind: "income",
    date: income.incomeDate,
    title: income.description,
    detail: income.savingsPercentage > 0 ? `Ahorro ${income.savingsPercentage} %` : "",
    note: "",
    amount: income.totalAmount,
    status: income.isReceived
        ? { label: "Recibido", tone: "success" }
        : income.incomeDate <= today
            ? { label: "Por confirmar", tone: "warning" }
            : { label: "Programado", tone: "neutral" },
    done: false,
    received: income.isReceived,
})

// "Laptop (cuota 4/12)": el número de la cuota que cae en esa fecha
const installmentTitle = (subscription, date) => {
    const number = subscription.installmentsDone + 1 + monthIndex(date) - monthIndex(subscription.nextDueDate)
    return `${subscription.description} (cuota ${number}/${subscription.totalInstallments})`
}

const subscriptionEvent = (subscription, date, today) => ({
    id: `subscription-${subscription.id}-${date}`,
    type: "subscription",
    kind: "subscription",
    installment: subscription.totalInstallments != null,
    date,
    title: subscription.totalInstallments != null ? installmentTitle(subscription, date) : subscription.description,
    detail: `${subscription.categoryName} · ${subscription.autoCharge ? "Se descuenta sola" : "Tú confirmas el pago"}`,
    note: "",
    // En la moneda principal: una suscripción en otra moneda cuenta con lo que vale hoy (null si hoy no hay tipo de cambio)
    amount: subscription.mainAmount ?? null,
    status:
        date > today
            ? { label: "Programada", tone: "neutral" }
            : subscription.autoCharge
                ? { label: "Sin saldo", tone: "danger" }
                : { label: "Por confirmar", tone: "warning" },
    done: false,
})

// El cierre y el pago de una tarjeta de crédito: caen el mismo día todos los meses (el último del mes si es más corto),
// mientras la tarjeta exista. A diferencia de una suscripción, no tienen fecha de inicio: se repiten siempre.
const creditCardEvent = (card, date, kind) => ({
    id: `card-${kind}-${card.id}-${date}`,
    type: "creditCard",
    kind,
    date,
    title: card.name,
    detail: kind === "cardClosing" ? "Fecha de cierre" : "Último día de pago",
    note: "",
    amount: null,
    status: null,
    done: false,
})

// Las fechas de cierre (closingDay) y de pago (dueDay) de una tarjeta dentro de [from, to], un par por mes del rango.
export const creditCardOccurrences = (card, from, to) => {
    const start = parseDate(from)
    const end = monthIndex(to)
    const dates = { closing: [], due: [] }
    let cursor = { year: start.year, month: start.month }

    while (cursor.year * 12 + cursor.month <= end) {
        const closing = dateKey(cursor.year, cursor.month, Math.min(card.closingDay, daysInMonth(cursor.year, cursor.month)))
        const due = dateKey(cursor.year, cursor.month, Math.min(card.dueDay, daysInMonth(cursor.year, cursor.month)))
        if (closing >= from && closing <= to) dates.closing.push(closing)
        if (due >= from && due <= to) dates.due.push(due)
        cursor = shiftMonth(cursor, 1)
    }
    return dates
}

const compareEvents = (a, b) =>
    KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || Number(a.done) - Number(b.done) || a.title.localeCompare(b.title)

// Reúne los eventos de [from, to] agrupados por día: { "2026-10-05": [evento, ...] }. today: "YYYY-MM-DD".
// Las tareas sin fecha de vencimiento no tienen día y no aparecen.
export const buildCalendarEvents = ({ tasks = [], incomes = [], expenses = [], subscriptions = [], creditCards = [] }, from, to, today) => {
    const byDate = {}
    const inRange = (date) => date != null && date >= from && date <= to
    const add = (event) => {
        if (!byDate[event.date]) byDate[event.date] = []
        byDate[event.date].push(event)
    }

    tasks.forEach((task) => inRange(task.dueDate) && add(taskEvent(task, today)))
    expenses.forEach((expense) => inRange(expense.expenseDate) && add(expenseEvent(expense)))
    incomes.forEach((income) => inRange(income.incomeDate) && add(incomeEvent(income, today)))
    subscriptions.forEach((subscription) =>
        subscriptionOccurrences(subscription, from, to).forEach((date) => add(subscriptionEvent(subscription, date, today))),
    )
    creditCards.forEach((card) => {
        const { closing, due } = creditCardOccurrences(card, from, to)
        closing.forEach((date) => add(creditCardEvent(card, date, "cardClosing")))
        due.forEach((date) => add(creditCardEvent(card, date, "cardDue")))
    })

    Object.values(byDate).forEach((events) => events.sort(compareEvents))
    return byDate
}

// Las rayitas de un día: una por tipo presente, en orden fijo. muted: todo lo de ese tipo está terminado (tareas finalizadas).
export const dayMarks = (events) =>
    KIND_ORDER.flatMap((kind) => {
        const ofKind = events.filter((event) => event.kind === kind)
        return ofKind.length ? [{ kind, count: ofKind.length, muted: ofKind.every((event) => event.done) }] : []
    })

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

// "2 tareas · 1 gasto · 1 ingreso" (también es el texto accesible de cada día, porque el color solo no basta)
export const describeEvents = (events) => {
    if (!events.length) return "Sin movimientos"
    const count = (match) => events.filter(match).length
    const parts = [
        [count((e) => e.type === "task"), "tarea", "tareas"],
        [count((e) => e.kind === "expense"), "gasto", "gastos"],
        [count((e) => e.kind === "income"), "ingreso", "ingresos"],
        [count((e) => e.kind === "subscription" && !e.installment), "suscripción", "suscripciones"],
        [count((e) => e.installment), "cuota", "cuotas"],
        [count((e) => e.kind === "cardClosing"), "cierre de tarjeta", "cierres de tarjeta"],
        [count((e) => e.kind === "cardDue"), "pago de tarjeta", "pagos de tarjeta"],
    ]
    return parts.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many)).join(" · ")
}

const round2 = (value) => Math.round(value * 100) / 100

// Lo realmente gastado (incluye cobros de suscripciones ya registrados) y lo ya recibido ese día.
export const dayTotals = (events) => ({
    spent: round2(events.filter((e) => e.type === "expense").reduce((sum, e) => sum + e.amount, 0)),
    received: round2(events.filter((e) => e.type === "income" && e.received).reduce((sum, e) => sum + e.amount, 0)),
})
