import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { clearLastPath } from "../Guards/lastPath"
import { Paths } from "../Routes/Route"
import { on } from "../Utils/Events"
import { ensureFreshToken, SESSION_ENDED_EVENT, startAutoRefresh, stopAutoRefresh } from "../Utils/Session"

// Pegamento de la web con la sesión (no pinta nada):
// - al terminar la sesión (cierre voluntario o renovación rechazada) vuelve al login;
// - programa la renovación automática del JWT y la repasa al volver a la pestaña, porque los
//   temporizadores se atrasan cuando el equipo duerme o la pestaña queda en segundo plano.
const SessionManager = () => {
  const navigate = useNavigate()

  useEffect(() => {
    const stopListening = on(SESSION_ENDED_EVENT, () => {
      clearLastPath()
      navigate(Paths.Login, { replace: true })
    })

    const refreshIfNeeded = () => {
      if (document.visibilityState === "visible") ensureFreshToken().catch(() => {})
    }

    startAutoRefresh()
    document.addEventListener("visibilitychange", refreshIfNeeded)

    return () => {
      stopListening()
      stopAutoRefresh()
      document.removeEventListener("visibilitychange", refreshIfNeeded)
    }
  }, [navigate])

  return null
}

export default SessionManager
