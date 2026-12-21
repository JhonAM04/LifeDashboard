import { useContext } from "react"
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { BlurView } from "expo-blur"
import useAppearanceNow from "../appearance/useAppearanceNow"
import { GlassTargetContext } from "./glassContext"

// En Android el desenfoque real vuelve a calcularse en cada fotograma de la animación del fondo y de cada superficie
// de vidrio (cada tarjeta, la barra, las hojas), y eso hace que la app vaya a tirones. Los orbes ya son degradados
// suaves, así que allí se usa un tinte oscuro translúcido que se ve casi igual. Ponlo en true para volver al blur real.
export const REAL_BLUR = Platform.OS !== "android"

// Capa que va detrás del contenido de una superficie de vidrio (tarjeta, píldora...): desenfoque real o su sustituto.
const GlassBlur = ({ intensity = 35, style }: { intensity?: number; style?: StyleProp<ViewStyle> }) => {
  const target = useContext(GlassTargetContext)
  // Modo rendimiento (Ajustes → Apariencia): sin desenfoque en ninguna plataforma, solo el tinte oscuro
  const performanceMode = useAppearanceNow().performanceMode

  if (!REAL_BLUR || performanceMode) {
    const alpha = 0.2 + (intensity / 100) * 0.3
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(2,6,23,${alpha.toFixed(2)})` }, style]} />
  }

  const android =
    Platform.OS === "android" && target
      ? ({ blurTarget: target, blurMethod: "dimezisBlurViewSdk31Plus" } as const)
      : {}

  return <BlurView intensity={intensity} tint="dark" style={[StyleSheet.absoluteFill, style]} {...android} />
}

export default GlassBlur
