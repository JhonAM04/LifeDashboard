import { fontById, textColorById, textSizeById } from "../Utils/Appearance"
import { getAppearance, subscribeAppearance } from "../Utils/AppearanceStore"

// Pinta en la página el tamaño, el color y el estilo de la letra y el modo rendimiento. Se ejecuta al abrir la web y en cada cambio.
// - Tamaño: la web mide todo en rem, así que cambiar el tamaño de la raíz escala todo el texto (y el diseño con él).
// - Color: Tailwind escribe el texto blanco como var(--color-white); cambiar esa variable cambia el color de todo el texto.
// - Estilo: la fuente de la raíz la heredan los botones y campos.
// - Rendimiento: el CSS (index.css) lee data-perf para quitar animaciones y desenfoques.
const apply = () => {
  const appearance = getAppearance()
  const root = document.documentElement

  root.style.fontSize = appearance.textSize === "normal" ? "" : `${16 * textSizeById(appearance.textSize).scale}px`

  if (appearance.textColor === "white") root.style.removeProperty("--color-white")
  else root.style.setProperty("--color-white", textColorById(appearance.textColor).hex)

  root.style.fontFamily = fontById(appearance.fontFamily).css ?? ""
  root.dataset.perf = appearance.performanceMode ? "on" : "off"
}

export const startApplyingAppearance = () => {
  apply()
  subscribeAppearance(apply)
}
