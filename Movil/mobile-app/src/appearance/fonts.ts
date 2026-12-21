import { useSyncExternalStore } from "react"
import * as Font from "expo-font"
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular"
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium"
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold"
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold"
import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono/400Regular"
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono/500Medium"
import { JetBrainsMono_600SemiBold } from "@expo-google-fonts/jetbrains-mono/600SemiBold"
import { JetBrainsMono_700Bold } from "@expo-google-fonts/jetbrains-mono/700Bold"
import { Lora_400Regular } from "@expo-google-fonts/lora/400Regular"
import { Lora_500Medium } from "@expo-google-fonts/lora/500Medium"
import { Lora_600SemiBold } from "@expo-google-fonts/lora/600SemiBold"
import { Lora_700Bold } from "@expo-google-fonts/lora/700Bold"
import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular"
import { Nunito_500Medium } from "@expo-google-fonts/nunito/500Medium"
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold"
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold"

// Las fuentes elegibles (Utils/Appearance.js: FONTS). "system" es la del teléfono y no se carga. En el teléfono cada grosor es un archivo
// distinto, así que se cargan los cuatro que usa la app (normal, medio, seminegrita y negrita) y se elige el que pide cada texto.
export type FontWeightKey = "400" | "500" | "600" | "700"

const FILES: Record<string, Record<FontWeightKey, number>> = {
  inter: { "400": Inter_400Regular, "500": Inter_500Medium, "600": Inter_600SemiBold, "700": Inter_700Bold },
  nunito: { "400": Nunito_400Regular, "500": Nunito_500Medium, "600": Nunito_600SemiBold, "700": Nunito_700Bold },
  lora: { "400": Lora_400Regular, "500": Lora_500Medium, "600": Lora_600SemiBold, "700": Lora_700Bold },
  mono: { "400": JetBrainsMono_400Regular, "500": JetBrainsMono_500Medium, "600": JetBrainsMono_600SemiBold, "700": JetBrainsMono_700Bold },
}

// El grosor de un estilo ("600", "bold", 700...) al archivo de fuente más cercano
export const weightOf = (fontWeight: unknown): FontWeightKey => {
  const n = fontWeight === "bold" ? 700 : fontWeight === undefined || fontWeight === "normal" ? 400 : Number(fontWeight)
  if (n >= 650) return "700"
  if (n >= 550) return "600"
  if (n >= 450) return "500"
  return "400"
}

// El nombre con el que se registra cada archivo: "inter-600"
export const fontFamilyName = (fontId: string, fontWeight: unknown) => `${fontId}-${weightOf(fontWeight)}`

const loaded = new Set<string>()
const loading = new Set<string>()
const listeners = new Set<() => void>()
let version = 0

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Carga la fuente elegida (una vez). Mientras llega se sigue usando la del teléfono; al cargar, los textos se vuelven a pintar.
export const ensureFont = (fontId: string) => {
  const files = FILES[fontId]
  if (!files || loaded.has(fontId) || loading.has(fontId)) return
  loading.add(fontId)
  Font.loadAsync(Object.fromEntries(Object.entries(files).map(([weight, source]) => [`${fontId}-${weight}`, source])))
    .then(() => {
      loaded.add(fontId)
      version++
      listeners.forEach((listener) => listener())
    })
    .catch(() => undefined)
    .finally(() => loading.delete(fontId))
}

export const isFontLoaded = (fontId: string) => loaded.has(fontId)

// Hace que el componente se vuelva a pintar cuando termina de cargar una fuente
export const useFontsVersion = () => useSyncExternalStore(subscribe, () => version)
