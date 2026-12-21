// Deuda, interés y uso de la línea de cada tarjeta de crédito, para el resumen del dashboard. Compartido con la app móvil.
// No inventa ningún cálculo nuevo: junta por tarjeta lo que ya trae cada suscripción a cuotas (Installments.Summarize,
// calculado en el servidor) y lo que ya trae /dashboard/by-bank (ya separa el gasto de cada tarjeta del de los bancos).

const round2 = (value) => Math.round(value * 100) / 100

// Igual criterio que el servidor (DashboardService.GetInstallmentsAsync): activa = sin pausar y con cuotas por pagar.
const isActivePlan = (s) => s.isActive && s.installmentsDone < s.totalInstallments

export const creditCardUsagePercent = (card) =>
    card.creditLine > 0 ? round2(Math.min(card.balance / card.creditLine, 1) * 100) : 0

// Deuda e interés que quedan por pagar en las cuotas de una tarjeta (cardId null = cuotas sin tarjeta), y cuántas de
// cuántas cuotas ya se pagaron en total (incluye las pausadas y terminadas: son cuotas que ya se contaron igual).
export const creditCardInstallmentTotals = (subscriptions, cardId) => {
    const plans = (subscriptions ?? []).filter((s) => s.creditCardId === cardId && s.totalInstallments != null)
    const active = plans.filter(isActivePlan)

    const remainingDebt = round2(active.reduce((sum, s) => sum + (s.remainingDebt ?? 0), 0))
    const hasUnknownInterest = active.some((s) => s.remainingInterest == null)
    const remainingInterest = active.length === 0 || hasUnknownInterest ? null : round2(active.reduce((sum, s) => sum + s.remainingInterest, 0))

    return {
        activePlans: active.length,
        remainingDebt,
        remainingInterest,
        installmentsDone: plans.reduce((sum, s) => sum + s.installmentsDone, 0),
        installmentsTotal: plans.reduce((sum, s) => sum + s.totalInstallments, 0),
    }
}

// Cuánto se gastó con cada tarjeta en el periodo elegido, de más a menos. bankRows es el "banks" de /dashboard/by-bank
// (junta bancos y tarjetas; aquí se queda solo con las tarjetas).
export const creditCardSpendRows = (bankRows) => {
    const cards = (bankRows ?? []).filter((r) => r.creditCardId != null)
    const total = round2(cards.reduce((sum, r) => sum + r.expenses, 0))
    return cards
        .map((r) => ({
            creditCardId: r.creditCardId,
            name: r.name,
            amount: r.expenses,
            share: total === 0 ? 0 : round2((r.expenses / total) * 100),
        }))
        .sort((a, b) => b.amount - a.amount)
}

// Una fila por tarjeta del usuario: deuda, línea usada, avance de sus cuotas y cuánto se le gastó en el periodo,
// marcando con mostUsed la que más gasto tuvo (si alguna tuvo gasto).
export const creditCardOverview = (cards, subscriptions, bankRows) => {
    const spendRows = creditCardSpendRows(bankRows)
    const topCardId = spendRows[0]?.amount > 0 ? spendRows[0].creditCardId : null

    return (cards ?? []).map((card) => {
        const installments = creditCardInstallmentTotals(subscriptions, card.id)
        const spend = spendRows.find((r) => r.creditCardId === card.id)
        return {
            id: card.id,
            name: card.name,
            balance: card.balance,
            creditLine: card.creditLine,
            usagePercent: creditCardUsagePercent(card),
            closingDay: card.closingDay,
            dueDay: card.dueDay,
            monthSpend: spend?.amount ?? 0,
            monthShare: spend?.share ?? 0,
            mostUsed: card.id === topCardId,
            ...installments,
        }
    })
}

// Todas las compras a cuotas activas o pausadas (con tarjeta o sin ella), para ver cuántas cuotas de cuántas vamos
// pagando en cada una. Las terminadas no aparecen: ya no son un pendiente.
export const activeInstallmentPlans = (subscriptions) =>
    (subscriptions ?? [])
        .filter((s) => s.totalInstallments != null && s.status !== "completed")
        .sort((a, b) => (a.creditCardName ?? "").localeCompare(b.creditCardName ?? "") || a.description.localeCompare(b.description))
