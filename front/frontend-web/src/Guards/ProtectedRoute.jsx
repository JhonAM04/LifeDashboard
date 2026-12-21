import { useEffect } from "react"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { Paths } from "../Routes/Route"
import { isAuthenticated } from "../Utils/Auth"
import { saveLastPath } from "./lastPath"

// Solo deja pasar a quien tenga sesión. Recuerda la página para poder volver a ella.
const ProtectedRoute = () => {
  const location = useLocation()
  const authenticated = isAuthenticated()

  useEffect(() => {
    if (authenticated) saveLastPath(location.pathname + location.search)
  }, [authenticated, location.pathname, location.search])

  if (!authenticated) {
    return <Navigate to={Paths.Login} replace state={{ from: location }} />
  }

  return <Outlet />
}

export default ProtectedRoute
