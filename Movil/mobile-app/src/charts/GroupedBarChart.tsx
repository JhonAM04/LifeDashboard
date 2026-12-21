import { useId, useState } from "react"
import { GestureResponderEvent, LayoutChangeEvent, Pressable, View } from "react-native"
import Svg, { Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg"
import { chartColors, chartFont, colors } from "../theme"
import { clamp, lighten, niceScale } from "./scale"
import ChartTooltip, { TooltipRow } from "./Tooltip"
import { useProgress } from "./useProgress"

export type BarGroup = { label: string; values: number[] }
export type BarSeries = { label: string; color: string }

type Props = {
  groups: BarGroup[]
  series: BarSeries[]
  formatAxis: (value: number) => string
  formatValue: (value: number) => string
  tooltipTitle: (group: BarGroup, index: number) => string
  // Filas extra al final del cuadro de valores (ej. el balance del mes)
  extraRows?: (group: BarGroup, index: number) => TooltipRow[]
  height?: number
}

const PAD = { left: 54, right: 10, top: 12, bottom: 26 }
const MAX_BAR = 22
const BAR_GAP = 3

// Columna con las esquinas superiores redondeadas (4 px) y la base recta, como en la web.
const columnPath = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(4, w / 2, h)
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`
}

// Columnas agrupadas (una por serie dentro de cada mes). Crecen desde la base al aparecer; al tocar un mes se ven sus valores.
const GroupedBarChart = ({ groups, series, formatAxis, formatValue, tooltipTitle, extraRows, height = 230 }: Props) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const progress = useProgress(900, 0, groups)

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)

  const { max, ticks } = niceScale(Math.max(0, ...groups.flatMap((g) => g.values)))
  const innerW = Math.max(width - PAD.left - PAD.right, 1)
  const innerH = height - PAD.top - PAD.bottom
  const baseline = PAD.top + innerH
  const band = innerW / Math.max(groups.length, 1)
  const barWidth = clamp(band * 0.26, 6, MAX_BAR)
  const clusterWidth = series.length * barWidth + (series.length - 1) * BAR_GAP

  const sy = (v: number) => PAD.top + innerH - (v / max) * innerH
  const groupX = (i: number) => PAD.left + band * i

  const onPress = (event: GestureResponderEvent) => {
    const index = clamp(Math.floor((event.nativeEvent.locationX - PAD.left) / band), 0, groups.length - 1)
    setSelected((current) => (current === index ? null : index))
  }

  const group = selected !== null ? groups[selected] : null
  const rows: TooltipRow[] = group
    ? [
        ...series.map((s, k) => ({ label: s.label, color: s.color, display: formatValue(group.values[k]) })),
        ...(extraRows && selected !== null ? extraRows(group, selected) : []),
      ]
    : []

  return (
    <View style={{ height }} onLayout={onLayout}>
      {width > 0 && (
        <>
          <Svg width={width} height={height}>
            <Defs>
              {series.map((s, k) => (
                <LinearGradient key={k} id={`bar-${uid}-${k}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={lighten(s.color, 0.4)} />
                  <Stop offset="1" stopColor={s.color} />
                </LinearGradient>
              ))}
            </Defs>

            {ticks.map((tick) => (
              <G key={tick}>
                <Line x1={PAD.left} x2={width - PAD.right} y1={sy(tick)} y2={sy(tick)} stroke={chartColors.grid} strokeWidth={1} />
                <SvgText fontFamily={chartFont} x={PAD.left - 8} y={sy(tick) + 4} fill={colors.textMuted} fontSize={10.5} textAnchor="end">
                  {formatAxis(tick)}
                </SvgText>
              </G>
            ))}

            {selected !== null && (
              <Rect x={groupX(selected) + 2} y={PAD.top} width={band - 4} height={innerH} rx={8} fill="rgba(255,255,255,0.07)" />
            )}

            {groups.map((g, i) => {
              const start = groupX(i) + (band - clusterWidth) / 2
              return (
                <G key={g.label}>
                  {g.values.map((value, k) => {
                    const h = ((baseline - sy(value)) * progress)
                    return h > 0.5 ? (
                      <Path
                        key={k}
                        d={columnPath(start + k * (barWidth + BAR_GAP), baseline - h, barWidth, h)}
                        fill={`url(#bar-${uid}-${k})`}
                        opacity={selected === null || selected === i ? 1 : 0.55}
                      />
                    ) : null
                  })}
                  <SvgText fontFamily={chartFont} x={groupX(i) + band / 2} y={height - 7} fill={colors.textMuted} fontSize={10.5} textAnchor="middle">
                    {g.label}
                  </SvgText>
                </G>
              )
            })}
          </Svg>

          <Pressable
            style={{ position: "absolute", left: 0, top: 0, width, height }}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel="Gráfico. Toca un mes para ver sus valores."
          />

          {group && selected !== null && (
            <ChartTooltip x={groupX(selected) + band / 2} containerWidth={width} title={tooltipTitle(group, selected)} rows={rows} />
          )}
        </>
      )}
    </View>
  )
}

export default GroupedBarChart
