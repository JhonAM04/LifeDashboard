import Svg, { Path } from "react-native-svg"
import { curveMonotoneX, line } from "d3-shape"
import { colors } from "../theme"
import PulseMark from "./PulseMark"
import { useProgress } from "./useProgress"

type Props = { values: number[]; color: string; width?: number; height?: number }

// Mini gráfico de las tarjetas de indicadores: historial en gris y el periodo actual con el color de la métrica.
const Sparkline = ({ values, color, width = 96, height = 44 }: Props) => {
  const progress = useProgress(900, 150, values)
  if (values.length === 0) return null

  const pad = 7
  const min = Math.min(...values) - 1
  const max = Math.max(...values) + 1
  const sx = (i: number) => pad + (values.length > 1 ? (i / (values.length - 1)) * (width - pad * 2) : (width - pad * 2) / 2)
  const sy = (v: number) => pad + (1 - (v - min) / (max - min)) * (height - pad * 2)

  const visible = Math.max(2, Math.round(values.length * progress))
  const path = line<number>()
    .x((_, i) => sx(i))
    .y((v) => sy(v))
    .curve(curveMonotoneX)(values.slice(0, visible))

  const last = values.length - 1

  return (
    <Svg width={width} height={height}>
      <Path d={path ?? ""} stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {progress > 0.98 && <PulseMark cx={sx(last)} cy={sy(values[last])} color={color} />}
    </Svg>
  )
}

export default Sparkline
