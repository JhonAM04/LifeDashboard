import { createContext, RefObject } from "react"
import { View } from "react-native"

// En Android, expo-blur solo desenfoca lo que hay dentro de un BlurTargetView. AppBackground crea ese objetivo
// (el fondo animado) y lo comparte por aquí; en iOS y web no hace falta y vale null.
export const GlassTargetContext = createContext<RefObject<View | null> | null>(null)
