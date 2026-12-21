import { useSyncExternalStore } from "react"
import { TextStyle } from "react-native"
import { fontById, textColorById, textSizeById, tintWhite } from "../Utils/Appearance"
import { getAppearance, subscribeAppearance } from "../Utils/AppearanceStore"
import { fontFamilyName, isFontLoaded, useFontsVersion } from "./fonts"

export type TextAppearance = { scale: number; hex: string; fontId: string; fontReady: boolean }

// Tamaño, color y fuente de letra en uso. Devuelve el mismo objeto mientras no cambien (para poder comparar), y los componentes de
// texto se vuelven a pintar cuando cambia la preferencia o termina de cargar la fuente.
let cache: { key: string; value: TextAppearance } | null = null

const snapshot = (): TextAppearance => {
  const appearance = getAppearance()
  const fontId = fontById(appearance.fontFamily).id
  const value = {
    scale: textSizeById(appearance.textSize).scale,
    hex: textColorById(appearance.textColor).hex,
    fontId,
    fontReady: fontId !== "system" && isFontLoaded(fontId),
  }
  const key = `${value.scale}|${value.hex}|${value.fontId}|${value.fontReady}`
  if (cache?.key !== key) cache = { key, value }
  return cache.value
}

export const useTextAppearance = (): TextAppearance => {
  useFontsVersion()
  return useSyncExternalStore(subscribeAppearance, snapshot)
}

// ¿Es el diseño de siempre (tamaño normal, letra blanca, fuente del teléfono)? Entonces no hay nada que cambiar.
export const isDefaultText = (t: TextAppearance) => t.scale === 1 && t.hex.toLowerCase() === "#ffffff" && !t.fontReady

// Lo que hay que cambiar en el estilo de un texto para aplicar las preferencias, o null si nada:
//  - tamaño: solo si el texto trae su propio tamaño (uno anidado sin tamaño hereda el de su padre, que ya está escalado)
//  - color: solo el blanco (y sus transparencias); los demás colores (estados, gráficos) se respetan
//  - fuente: el archivo que corresponde al grosor del texto
export const textOverride = (base: TextStyle | undefined, t: TextAppearance): TextStyle | null => {
  if (isDefaultText(t)) return null
  const out: TextStyle = {}

  if (t.scale !== 1 && typeof base?.fontSize === "number") {
    out.fontSize = base.fontSize * t.scale
    if (typeof base.lineHeight === "number") out.lineHeight = base.lineHeight * t.scale
  }
  if (typeof base?.color === "string") {
    const tinted = tintWhite(base.color, t.hex)
    if (tinted !== base.color) out.color = tinted
  }
  if (t.fontReady) {
    out.fontFamily = fontFamilyName(t.fontId, base?.fontWeight)
    // Con una fuente propia el grosor lo da el archivo: si se dejara fontWeight Android lo engordaría otra vez
    out.fontWeight = "normal"
  }
  return Object.keys(out).length > 0 ? out : null
}
