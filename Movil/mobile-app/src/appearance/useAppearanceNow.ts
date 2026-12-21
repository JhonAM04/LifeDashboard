import { useSyncExternalStore } from "react"
import { getAppearance, subscribeAppearance } from "../Utils/AppearanceStore"

// La apariencia en uso (fondo, tamaño, color, fuente, modo rendimiento); el componente se vuelve a pintar cuando cambia
const useAppearanceNow = () => useSyncExternalStore(subscribeAppearance, getAppearance)

export default useAppearanceNow
