import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { AppState } from "react-native"
import { initAuth, isAuthenticated } from "../Utils/Auth"
import { on } from "../Utils/Events"
import { ensureFreshToken, SESSION_ENDED_EVENT, startAutoRefresh, stopAutoRefresh } from "../Utils/Session"

type AuthState = {
  // La sesión guardada ya se cargó (hasta entonces no se sabe si hay sesión)
  ready: boolean
  signedIn: boolean
  // Se llama después de un login correcto
  signIn: () => void
}

const AuthContext = createContext<AuthState>({ ready: false, signedIn: false, signIn: () => {} })

// Equivalente móvil de SessionManager + los guards de la web:
// carga la sesión, decide si se muestra el login o la app, vuelve al login cuando la sesión termina y mantiene
// el JWT fresco (al volver a la app desde segundo plano, porque los temporizadores se pausan).
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    let active = true

    initAuth().finally(() => {
      if (!active) return
      setSignedIn(isAuthenticated())
      setReady(true)
      startAutoRefresh()
    })

    const stopListening = on(SESSION_ENDED_EVENT, () => setSignedIn(false))
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") ensureFreshToken().catch(() => {})
    })

    return () => {
      active = false
      stopListening()
      stopAutoRefresh()
      appState.remove()
    }
  }, [])

  const signIn = useCallback(() => setSignedIn(true), [])
  const value = useMemo(() => ({ ready, signedIn, signIn }), [ready, signedIn, signIn])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
