import { ReactNode, useEffect, useMemo, useRef } from "react"
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native"
import { BlurTargetView } from "expo-blur"
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg"
import { ensureFont } from "../appearance/fonts"
import useAppearanceNow from "../appearance/useAppearanceNow"
import useReducedMotion from "../Platform/useReducedMotion"
import { backgroundById, isMoving } from "../Utils/Appearance"
import { buildLayers } from "../Utils/Scenes"
import { SceneLayer } from "./background/LayerShapes"
import SceneLayers from "./background/SceneLayers"
import { REAL_BLUR } from "./GlassBlur"
import { GlassTargetContext } from "./glassContext"

// Cuadrícula muy tenue, como la de la web
const Grid = ({ width, height }: { width: number; height: number }) => (
  <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <Pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
        <Line x1="0" y1="0" x2="0" y2="48" stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1} />
        <Line x1="0" y1="0" x2="48" y2="0" stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1} />
      </Pattern>
    </Defs>
    <Rect width="100%" height="100%" fill="url(#grid)" />
  </Svg>
)

// Fondo de toda la app: el que eligió el usuario en Ajustes → Apariencia (Aurora si no eligió ninguno), con sus figuras en movimiento
// o quieto (fondos estáticos, modo rendimiento o "reducir movimiento" del sistema).
// Envuelve a la app: lo de abajo se dibuja sobre este fondo y el vidrio lo desenfoca.
const AppBackground = ({ children }: { children: ReactNode }) => {
  const { width, height } = useWindowDimensions()
  const reduced = useReducedMotion()
  const appearance = useAppearanceNow()
  const background = backgroundById(appearance.background)
  const moving = isMoving(background, appearance.performanceMode, reduced)
  const layers = useMemo(() => buildLayers(background, width, height) as unknown as SceneLayer[], [background, width, height])
  const targetRef = useRef<View>(null)
  const useBlurTarget = Platform.OS === "android" && REAL_BLUR && !appearance.performanceMode

  // La fuente elegida se carga en cuanto se sabe cuál es (mientras tanto se ve la del teléfono)
  useEffect(() => {
    ensureFont(appearance.fontFamily)
  }, [appearance.fontFamily])

  const scene = (
    <>
      <SceneLayers layers={layers} width={width} height={height} moving={moving} idPrefix={background.id} />
      {background.grid && <Grid width={width} height={height} />}
    </>
  )

  return (
    <GlassTargetContext.Provider value={useBlurTarget ? targetRef : null}>
      <View style={[styles.root, { backgroundColor: background.base }]}>
        {useBlurTarget ? (
          <BlurTargetView ref={targetRef} style={StyleSheet.absoluteFill}>
            {scene}
          </BlurTargetView>
        ) : (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {scene}
          </View>
        )}
        {children}
      </View>
    </GlassTargetContext.Provider>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
})

export default AppBackground
