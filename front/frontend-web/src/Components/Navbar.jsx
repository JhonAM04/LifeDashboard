import { useEffect, useRef, useState } from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import useApi from "../Hooks/UseApi"
import useProfile from "../Hooks/UseProfile"
import { Paths } from "../Routes/Route"
import { getUser } from "../Utils/Auth"
import Avatar from "./Avatar"
import Icon from "./Icon"

// Cada página nueva se agrega aquí y aparece en la isla.
const NAV_ITEMS = [
  { to: Paths.Home, label: "Inicio", icon: "home" },
  { to: Paths.Tasks, label: "Tareas", icon: "tasks" },
  { to: Paths.Finance, label: "Finanzas", icon: "wallet" },
  { to: Paths.Calendar, label: "Calendario", icon: "calendar" },
  { to: Paths.Budget, label: "¿Me alcanza?", icon: "calculator" },
]

const MENU_ITEMS = [
  { label: "Modificar perfil", icon: "edit", to: Paths.Profile },
  { label: "Ajustes", icon: "sliders", to: Paths.Settings },
]

const glass =
  "border border-white/25 bg-white/10 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.4)]"

// El desplegable flota sobre el contenido de cada página: lleva un fondo más oscuro para que su texto siempre se lea.
const menuGlass = glass.replace("bg-white/10", "bg-slate-950/75")

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const wrapperRef = useRef(null)
  const { apiLogout } = useApi()
  const navigate = useNavigate()
  const { profile } = useProfile()

  // El perfil trae foto y el nombre al día; mientras carga (o si falla) se usa lo que dice el token.
  const tokenUser = getUser()
  const name = profile?.fullName || tokenUser?.fullName
  const email = profile?.email || tokenUser?.email
  const hasMenuHeader = Boolean(name || email)
  const hasPhoto = Boolean(profile?.avatarUrl)

  useEffect(() => {
    if (!menuOpen) return

    const handleClick = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setMenuOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false)
    }

    document.addEventListener("mousedown", handleClick)
    document.addEventListener("keydown", handleKey)
    return () => {
      document.removeEventListener("mousedown", handleClick)
      document.removeEventListener("keydown", handleKey)
    }
  }, [menuOpen])

  const handleMenuItem = (item) => {
    setMenuOpen(false)
    if (item.to) navigate(item.to)
    else toast.info("Próximamente")
  }

  const handleLogout = () => {
    setMenuOpen(false)
    apiLogout()
    toast.success("Sesión cerrada")
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div ref={wrapperRef} className="pointer-events-auto relative animate-island motion-reduce:animate-none">
        {/* Isla */}
        <nav className={`relative flex items-center gap-1 rounded-full p-1.5 ${glass}`}>
          <div className="pointer-events-none absolute inset-0 rounded-full bg-linear-to-b from-white/25 via-white/5 to-transparent" />

          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              aria-label={item.label}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `group relative flex h-11 w-11 items-center justify-center rounded-full transition ${
                  isActive
                    ? "bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                    : "text-white/60 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon name={item.icon} className="h-5.5 w-5.5" />
              <span className="pointer-events-none absolute left-1/2 top-full z-10 mt-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs text-white opacity-0 transition group-hover:opacity-100">
                {item.label}
              </span>
            </NavLink>
          ))}

          <span className="relative mx-2 h-6 w-px bg-white/20 sm:mx-6" />

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Perfil"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition ${
              hasPhoto
                ? `p-0.75 ring-2 hover:ring-white/60 ${menuOpen ? "ring-white/70" : "ring-white/25"}`
                : menuOpen
                  ? "bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Avatar url={profile?.avatarUrl} name={profile?.fullName} />
          </button>
        </nav>

        {/* Desplegable: hermano de la isla (no hijo) para que su vidrio también desenfoque el fondo */}
        {menuOpen && (
          <div
            role="menu"
            className={`absolute right-0 top-full mt-3 w-64 origin-top-right animate-menu overflow-hidden rounded-2xl p-1.5 ${menuGlass}`}
          >
            <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/20 via-white/5 to-transparent" />

            {hasMenuHeader && (
              <div className="relative flex items-center gap-3 border-b border-white/15 px-3 pb-2.5 pt-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/60">
                  <Avatar url={profile?.avatarUrl} name={profile?.fullName} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{name || "Mi cuenta"}</p>
                  {email && <p className="truncate text-xs text-white/55">{email}</p>}
                </div>
              </div>
            )}

            <div className="relative py-1">
              {MENU_ITEMS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => handleMenuItem(item)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon name={item.icon} className="h-4.5 w-4.5" />
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative border-t border-white/15 pt-1">
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-rose-200 transition hover:bg-rose-500/20 hover:text-rose-100"
              >
                <Icon name="logout" className="h-4.5 w-4.5" />
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}

export default Navbar
