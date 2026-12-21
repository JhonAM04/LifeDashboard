import { useCallback, useEffect, useMemo, useState } from "react"
import useApi from "../Hooks/UseApi"
import { ProfileContext } from "./ProfileContext"

// Carga el perfil una vez y lo comparte: el navbar (foto y nombre) y la página de perfil leen y actualizan lo mismo.
const ProfileProvider = ({ children }) => {
  const { apiGetProfile } = useApi()
  const [state, setState] = useState({ profile: null, loading: true })

  useEffect(() => {
    let cancelled = false

    apiGetProfile()
      .then((profile) => !cancelled && setState({ profile, loading: false }))
      // Si falla, el navbar usa el nombre del token y el ícono; la página de perfil ofrece reintentar.
      .catch(() => !cancelled && setState({ profile: null, loading: false }))

    return () => {
      cancelled = true
    }
  }, [apiGetProfile])

  const setProfile = useCallback((profile) => setState({ profile, loading: false }), [])

  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }))
    try {
      setState({ profile: await apiGetProfile(), loading: false })
    } catch {
      setState({ profile: null, loading: false })
    }
  }, [apiGetProfile])

  const value = useMemo(() => ({ ...state, setProfile, reload }), [state, setProfile, reload])

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export default ProfileProvider
