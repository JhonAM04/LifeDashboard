import { StyleSheet, View } from "react-native"
import { usePulse } from "../charts/useProgress"
import { colors, radius } from "../theme"

// Marcador de posición que respira mientras llegan los datos
const Skeleton = ({ height, borderRadius = radius.card }: { height: number; borderRadius?: number }) => {
  const pulse = usePulse(1400)
  return <View style={[styles.box, { height, borderRadius, opacity: 0.5 + 0.5 * Math.sin(pulse * Math.PI) }]} />
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", backgroundColor: colors.glassFill },
})

export default Skeleton
