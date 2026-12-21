import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { buildCalendarEvents, buildMonthGrid, clampMonth, dateKey, monthKey, parseDate, shiftMonth } from "../Utils/Calendar"
import { todayString } from "../Utils/Dates"
import { on } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../Utils/Finance"
import useApi from "./UseApi"

const errorMessage = (error) => (error instanceof Error ? error.message : "Ocurrió un error inesperado.")

// Mes visible alrededor del cual se guardan gastos: el anterior y el siguiente completan los días de los bordes de la cuadrícula.
const windowAround = (cursor) => [shiftMonth(cursor, -1), cursor, shiftMonth(cursor, 1)]

// Mismo calendario en móvil y web. Tareas, ingresos, suscripciones y tarjetas de crédito se piden completos; los gastos,
// mes a mes (se guardan al pasar por ellos). Todo se reúne por día en el cliente: no hace falta ningún endpoint nuevo.
const useCalendar = () => {
    const { apiGetTasks, apiGetIncomes, apiGetSubscriptions, apiGetExpenses, apiGetCreditCards } = useApi()
    const today = todayString()

    const [cursor, setCursor] = useState(() => {
        const { year, month } = parseDate(todayString())
        return { year, month }
    })
    const [selected, setSelected] = useState(today)
    const [base, setBase] = useState(null) // { tasks, incomes, subscriptions }
    const [expenses, setExpenses] = useState({}) // { "2026-10": [gastos] }
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState("")

    const mounted = useRef(true)
    const requested = useRef(new Set())
    const cursorRef = useRef(cursor)

    useEffect(() => {
        mounted.current = true
        return () => {
            mounted.current = false
        }
    }, [])

    useEffect(() => {
        cursorRef.current = cursor
    }, [cursor])

    // Tareas, ingresos, suscripciones y tarjetas de crédito
    const loadBase = useCallback(async () => {
        const [tasks, incomes, subscriptions, creditCards] = await Promise.all([
            apiGetTasks(), apiGetIncomes(), apiGetSubscriptions(), apiGetCreditCards(),
        ])
        return { tasks, incomes, subscriptions, creditCards }
    }, [apiGetTasks, apiGetIncomes, apiGetSubscriptions, apiGetCreditCards])

    useEffect(() => {
        loadBase()
            .then((data) => mounted.current && setBase(data))
            .catch((e) => mounted.current && setError(errorMessage(e)))
    }, [loadBase])

    // Gastos de los meses que se van necesitando
    useEffect(() => {
        windowAround(cursor).forEach(({ year, month }) => {
            const key = monthKey(year, month)
            if (requested.current.has(key)) return
            requested.current.add(key)
            apiGetExpenses({ month: month + 1, year })
                .then((list) => mounted.current && setExpenses((prev) => ({ ...prev, [key]: list })))
                .catch((e) => {
                    requested.current.delete(key) // se vuelve a intentar al reintentar o al volver a pasar por ese mes
                    if (mounted.current) setError(errorMessage(e))
                })
        })
    }, [cursor, apiGetExpenses])

    // Vuelve a pedir todo (pull to refresh, volver a la pantalla, reintentar). Sin vaciar nada: no parpadea.
    const reload = useCallback(async () => {
        setRefreshing(true)
        setError("")
        try {
            const months = windowAround(cursorRef.current)
            const [data, ...lists] = await Promise.all([
                loadBase(),
                ...months.map(({ year, month }) => apiGetExpenses({ month: month + 1, year })),
            ])
            if (!mounted.current) return
            const keys = months.map(({ year, month }) => monthKey(year, month))
            requested.current = new Set(keys)
            setBase(data)
            setExpenses(Object.fromEntries(keys.map((key, i) => [key, lists[i]])))
        } catch (e) {
            if (mounted.current) setError(errorMessage(e))
        } finally {
            if (mounted.current) setRefreshing(false)
        }
    }, [loadBase, apiGetExpenses])

    // Si se confirma un ingreso o una suscripción desde el aviso global, lo que se ve aquí cambia.
    useEffect(() => on(FINANCE_UPDATED_EVENT, reload), [reload])

    const goTo = useCallback((target) => {
        const { year, month } = clampMonth(target)
        setCursor({ year, month })
        // Al cambiar de mes se selecciona hoy si está en ese mes, y si no, el día 1.
        const now = parseDate(todayString())
        setSelected(dateKey(year, month, now.year === year && now.month === month ? now.day : 1))
    }, [])

    const goPrev = useCallback(() => goTo(shiftMonth(cursorRef.current, -1)), [goTo])
    const goNext = useCallback(() => goTo(shiftMonth(cursorRef.current, 1)), [goTo])
    const goToday = useCallback(() => goTo(parseDate(todayString())), [goTo])

    // Un día de otro mes (los grises de los bordes) lleva a ese mes.
    const selectDay = useCallback((date) => {
        const { year, month } = parseDate(date)
        const current = cursorRef.current
        if (year !== current.year || month !== current.month) setCursor({ year, month })
        setSelected(date)
    }, [])

    const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor])

    const eventsByDate = useMemo(() => {
        if (!base) return {}
        return buildCalendarEvents(
            { ...base, expenses: Object.values(expenses).flat() },
            grid[0].date,
            grid[grid.length - 1].date,
            today,
        )
    }, [base, expenses, grid, today])

    const loading = (!base || expenses[monthKey(cursor.year, cursor.month)] === undefined) && !error
    const undatedTasks = base ? base.tasks.filter((task) => !task.isCompleted && !task.dueDate).length : 0

    return {
        cursor,
        today,
        selected,
        grid,
        eventsByDate,
        selectedEvents: eventsByDate[selected] ?? [],
        undatedTasks,
        loading,
        refreshing,
        error,
        goTo,
        goPrev,
        goNext,
        goToday,
        selectDay,
        reload,
    }
}

export default useCalendar
