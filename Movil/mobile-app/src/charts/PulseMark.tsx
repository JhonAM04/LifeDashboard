import { Circle, G } from "react-native-svg"
import { chartColors } from "../theme"
import { usePulse } from "./useProgress"

// Punto del último valor: 8 px con anillo del color de la superficie y un pulso suave a su alrededor.
// Va dentro de un <Svg>.
const PulseMark = ({ cx, cy, color }: { cx: number; cy: number; color: string }) => {
  const pulse = usePulse()

  return (
    <G>
      <Circle cx={cx} cy={cy} r={4 + pulse * 9} fill={color} opacity={0.5 * (1 - pulse)} />
      <Circle cx={cx} cy={cy} r={4.5} fill={color} stroke={chartColors.surface} strokeWidth={2} />
    </G>
  )
}

export default PulseMark
