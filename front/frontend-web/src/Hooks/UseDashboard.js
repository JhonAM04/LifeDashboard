import { useCallback, useEffect, useState } from "react"
import { notify } from "../Platform/notify"
import { todayString } from "../Utils/Dates"
import useApi from "./UseApi"

// Series largas: sirven para los gráficos (últimos 6) y para los mini gráficos de los indicadores (12).
const SERIES_MONTHS = 12

// Carga en paralelo todo lo que muestra el Home. Cada sección es independiente:
// si una falla queda en null y las demás se muestran igual.
// reload() vuelve a pedirlo todo sin volver al estado de carga (refreshing indica que está en curso).
const useDashboard = () => {
  const { apiGetDashboard, apiGetTasks, apiGetWallet, apiGetCreditCards, apiGetSubscriptions } = useApi()
  const [state, setState] = useState({ loading: true, data: null, today: null })
  const [version, setVersion] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let cancelled = false
    const today = todayString()
    const base = { today }
    const series = { today, months: SERIES_MONTHS }

    const requests = {
      summary: apiGetDashboard("summary", base),
      pace: apiGetDashboard("spending-pace", base),
      categories: apiGetDashboard("expenses-by-category", base),
      finance: apiGetDashboard("income-vs-expenses", series),
      savings: apiGetDashboard("savings-trend", series),
      tasksByMonth: apiGetDashboard("tasks-by-month", series),
      taskStatus: apiGetDashboard("tasks-status", base),
      installments: apiGetDashboard("installments", base),
      wallet: apiGetWallet(),
      tasks: apiGetTasks(),
      creditCards: apiGetCreditCards(),
      subscriptions: apiGetSubscriptions(),
    }
    const names = Object.keys(requests)

    Promise.allSettled(Object.values(requests)).then((results) => {
      if (cancelled) return

      const data = {}
      const failures = []
      results.forEach((result, i) => {
        data[names[i]] = result.status === "fulfilled" ? result.value : null
        if (result.status === "rejected") failures.push(result.reason)
      })

      setState({ loading: false, data, today })
      setRefreshing(false)
      if (failures.length > 0) {
        notify.error("No se pudieron cargar algunos datos del dashboard", { description: failures[0].message })
      }
    })

    return () => {
      cancelled = true
    }
  }, [apiGetDashboard, apiGetTasks, apiGetWallet, apiGetCreditCards, apiGetSubscriptions, version])

  const reload = useCallback(() => {
    setRefreshing(true)
    setVersion((v) => v + 1)
  }, [])

  // version cambia con cada recarga: los gráficos que piden sus propios datos (por banco) la usan para volver a pedirlos
  return { ...state, refreshing, reload, version }
}

export default useDashboard
