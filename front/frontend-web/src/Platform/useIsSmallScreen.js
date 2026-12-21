import { useSyncExternalStore } from "react"

// Por debajo de este ancho (en píxeles) se considera un teléfono o una tablet: es el punto `lg` de Tailwind.
// Una computadora o laptop con la ventana a pantalla normal queda por encima. Cámbialo aquí si hace falta.
export const DESKTOP_MIN_WIDTH = 1024

const QUERY = `(max-width: ${DESKTOP_MIN_WIDTH - 1}px)`

const subscribe = (notify) => {
  const media = window.matchMedia(QUERY)
  media.addEventListener("change", notify)
  return () => media.removeEventListener("change", notify)
}

// true si la pantalla es más angosta que una computadora; se actualiza solo al girar el teléfono o cambiar el tamaño de la ventana.
const useIsSmallScreen = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)

export default useIsSmallScreen
