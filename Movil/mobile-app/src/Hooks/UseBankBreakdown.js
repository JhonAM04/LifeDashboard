import { useEffect, useState } from "react"
import { todayString } from "../Utils/Dates"
import useApi from "./UseApi"

// Lo que se gastó y lo que se recibió por banco en los últimos `months` meses (1 = el mes actual hasta hoy).
// Pide sus propios datos para poder cambiar el periodo sin recargar todo el dashboard; version es lo que cambia cuando el
// dashboard se recarga (UseDashboard) y fuerza a pedirlos de nuevo.
const useBankBreakdown = (version = 0) => {
  const { apiGetDashboard } = useApi()
  const [months, setMonths] = useState(1)
  const [state, setState] = useState({ loading: true, data: null, failed: false })

  useEffect(() => {
    let cancelled = false

    apiGetDashboard("by-bank", { today: todayString(), months })
      .then((data) => !cancelled && setState({ loading: false, data, failed: false }))
      .catch(() => !cancelled && setState((prev) => ({ loading: false, data: prev.data, failed: true })))

    return () => {
      cancelled = true
    }
  }, [apiGetDashboard, months, version])

  return { months, setMonths, ...state }
}

export default useBankBreakdown
