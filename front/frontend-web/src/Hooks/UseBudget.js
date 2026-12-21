import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { budgetVerdict, DEFAULT_HORIZON, habitFromHistory, newScenario, projectBudget, scenarioNotes } from "../Utils/Budget"
import { getUser } from "../Utils/Auth"
import { parseDate, shiftMonth } from "../Utils/Calendar"
import { todayString } from "../Utils/Dates"
import { on } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT, toAmount } from "../Utils/Finance"
import useApi from "./UseApi"

const errorMessage = (error) => (error instanceof Error ? error.message : "Ocurrió un error inesperado.")

// Los escenarios y los interruptores viven solo en esta sesión (nada se guarda en la cuenta), pero sobreviven a cambiar de página:
// se guardan aquí por usuario y se pierden al recargar. Así no se borra lo que se estaba probando por mirar otra pantalla.
const sessionSettings = new Map()

const initialSettings = () => ({
    includeSavings: true,
    includeScheduled: true,
    horizon: DEFAULT_HORIZON,
    // null = lo que sale del historial del usuario; en cuanto escribe algo, lo suyo
    habit: { enabled: null, income: null, spending: null },
    scenarios: /** @type {ReturnType<typeof newScenario>[]} */ ([]),
})

// Un monto escrito -> número (vacío o inválido = 0)
const amountOf = (text) => {
    const value = toAmount(text)
    return Number.isFinite(value) && value > 0 ? value : 0
}

// Un número -> el texto de un campo (0 = vacío)
const amountText = (value) => (value > 0 ? String(value) : "")

// Lo que la calculadora necesita saber de la cuenta: billetera, ingresos, suscripciones y cuotas, y los últimos meses (para el ritmo
// habitual). Si falla algo de lo primero no hay con qué calcular; si fallan los gastos de los meses pasados solo se pierde el ritmo
// habitual. Vuelve a pedirse al confirmar un ingreso o un cobro desde el aviso global.
const useBudgetData = () => {
    const { apiGetWallet, apiGetIncomes, apiGetSubscriptions, apiGetExpenses } = useApi()
    const [data, setData] = useState(null)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState("")
    const mounted = useRef(true)

    useEffect(() => {
        mounted.current = true
        return () => {
            mounted.current = false
        }
    }, [])

    const load = useCallback(async () => {
        const today = todayString()
        const now = parseDate(today)
        const past = [1, 2, 3].map((back) => shiftMonth(now, -back))

        const [wallet, incomes, subscriptions, ...expenseResults] = await Promise.all([
            apiGetWallet(),
            apiGetIncomes(),
            apiGetSubscriptions(),
            ...past.map(({ year, month }) => apiGetExpenses({ month: month + 1, year }).then(
                (value) => ({ ok: true, value }),
                () => ({ ok: false, value: [] }),
            )),
        ])

        const historyFailed = expenseResults.some((result) => !result.ok)
        const history = historyFailed
            ? { months: 0, income: 0, spending: 0, savingsShare: 0, failed: true }
            : { ...habitFromHistory({ incomes, expenses: expenseResults.flatMap((result) => result.value), today }), failed: false }
        return { today, wallet, incomes, subscriptions, history }
    }, [apiGetWallet, apiGetIncomes, apiGetSubscriptions, apiGetExpenses])

    const reload = useCallback(async () => {
        setRefreshing(true)
        setError("")
        try {
            const next = await load()
            if (mounted.current) setData(next)
        } catch (e) {
            if (mounted.current) setError(errorMessage(e))
        } finally {
            if (mounted.current) setRefreshing(false)
        }
    }, [load])

    useEffect(() => {
        load()
            .then((next) => mounted.current && setData(next))
            .catch((e) => mounted.current && setError(errorMessage(e)))
    }, [load])

    useEffect(() => on(FINANCE_UPDATED_EVENT, reload), [reload])

    return { data, refreshing, error, reload }
}

// Calculadora "¿Me alcanza?": los datos reales de la cuenta más los escenarios inventados, y el resultado en vivo.
// Mismo hook en web y móvil.
const useBudget = () => {
    const { data, refreshing, error, reload } = useBudgetData()

    const userKey = getUser()?.email ?? ""
    const [settings, setSettings] = useState(() => sessionSettings.get(userKey) ?? initialSettings())
    useEffect(() => {
        sessionSettings.set(userKey, settings)
    }, [userKey, settings])

    const patch = useCallback((changes) => setSettings((prev) => ({ ...prev, ...changes })), [])
    const patchHabit = useCallback((changes) => setSettings((prev) => ({ ...prev, habit: { ...prev.habit, ...changes } })), [])

    const addScenario = useCallback(
        (type) => {
            const scenario = newScenario(type)
            setSettings((prev) => ({ ...prev, scenarios: [...prev.scenarios, scenario] }))
            return scenario.id
        },
        [],
    )
    const updateScenario = useCallback(
        (id, changes) => setSettings((prev) => ({ ...prev, scenarios: prev.scenarios.map((s) => (s.id === id ? { ...s, ...changes } : s)) })),
        [],
    )
    const removeScenario = useCallback(
        (id) => setSettings((prev) => ({ ...prev, scenarios: prev.scenarios.filter((s) => s.id !== id) })),
        [],
    )

    const history = data?.history
    const habitIncomeText = settings.habit.income ?? amountText(history?.income ?? 0)
    const habitSpendingText = settings.habit.spending ?? amountText(history?.spending ?? 0)
    const habitEnabled = settings.habit.enabled ?? (history?.months ?? 0) > 0
    const savingsShare = history?.savingsShare ?? 0
    const habitNumbers = useMemo(
        () => ({ enabled: habitEnabled, income: amountOf(habitIncomeText), spending: amountOf(habitSpendingText), savingsShare }),
        [habitEnabled, habitIncomeText, habitSpendingText, savingsShare],
    )

    const projection = useMemo(
        () =>
            data
                ? projectBudget({
                      today: data.today,
                      horizon: settings.horizon,
                      wallet: data.wallet,
                      includeSavings: settings.includeSavings,
                      incomes: data.incomes,
                      subscriptions: data.subscriptions,
                      includeScheduled: settings.includeScheduled,
                      habit: habitNumbers,
                      scenarios: settings.scenarios,
                  })
                : null,
        [data, settings, habitNumbers],
    )

    const verdict = useMemo(() => (projection ? budgetVerdict(projection) : null), [projection])
    const notesFor = useCallback((item) => (projection ? scenarioNotes(item, projection, habitNumbers) : []), [projection, habitNumbers])

    return {
        loading: !data && !error,
        refreshing,
        error,
        reload,
        today: data?.today ?? todayString(),
        wallet: data?.wallet ?? null,
        history: history ?? null,
        includeSavings: settings.includeSavings,
        setIncludeSavings: (value) => patch({ includeSavings: value }),
        includeScheduled: settings.includeScheduled,
        setIncludeScheduled: (value) => patch({ includeScheduled: value }),
        horizon: settings.horizon,
        setHorizon: (value) => patch({ horizon: value }),
        habit: { enabled: habitEnabled, income: habitIncomeText, spending: habitSpendingText, months: history?.months ?? 0, failed: history?.failed ?? false },
        setHabitEnabled: (value) => patchHabit({ enabled: value }),
        setHabitIncome: (text) => patchHabit({ income: text }),
        setHabitSpending: (text) => patchHabit({ spending: text }),
        scenarios: settings.scenarios,
        addScenario,
        updateScenario,
        removeScenario,
        projection,
        verdict,
        notesFor,
    }
}

export default useBudget
