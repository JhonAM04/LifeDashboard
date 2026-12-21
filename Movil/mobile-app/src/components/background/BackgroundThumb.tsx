import { useMemo } from "react"
import { StyleSheet, View } from "react-native"
import { buildLayers } from "../../Utils/Scenes"
import { SceneLayer, StaticScene } from "./LayerShapes"

type Props = { background: { id: string; base: string }; selected?: boolean }

// Miniatura de un fondo del catálogo: el mismo dibujo, para una pantalla de referencia de 1280 × 800 y reducido, sin movimiento
const BackgroundThumb = ({ background }: Props) => {
  const layers = useMemo(() => buildLayers(background as never, 1280, 800) as unknown as SceneLayer[], [background])
  return (
    <View style={[styles.box, { backgroundColor: background.base }]}>
      <StaticScene layers={layers} width={1280} height={800} idPrefix={`thumb-${background.id}`} />
    </View>
  )
}

const styles = StyleSheet.create({
  box: { aspectRatio: 1280 / 800, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" },
})

export default BackgroundThumb
