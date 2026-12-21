import { Navigate, Outlet } from "react-router-dom"
import { Paths } from "../Routes/Route"
import { isAuthenticated } from "../Utils/Auth"
import { getLastPath } from "./lastPath"

// Páginas solo para visitantes (login). Si ya hay sesión, devuelve a la última página visitada.
const PublicRoute = () => {
  if (isAuthenticated()) {
    return <Navigate to={getLastPath() ?? Paths.Home} replace />
  }

  return <Outlet />
}

export default PublicRoute
