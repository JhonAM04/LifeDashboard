import { useId, useState } from "react"
import { GestureResponderEvent, LayoutChangeEvent, Pressable, View } from "react-native"
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg"
import { area, curveMonotoneX, line } from "d3-shape"
import { chartColors, chartFont, colors } from "../theme"
import PulseMark from "./PulseMark"
import { clamp, niceScale } from "./scale"
import ChartTooltip, { TooltipRow } from "./Tooltip"
import { useProgress } from "./useProgress"

export type Row = Record<string, number | string | null>

export type LineSeries = {
  key: string
  label: string
  color: string
  // Relleno degradado bajo la línea
  area?: boolean
  // Punto pulsante en el último valor
  endDot?: boolean
}

type Props = {
  data: Row[]
  series: LineSeries[]
  xLabel: (row: Row, index: number) => string
  // Índices que llevan etiqueta en el eje X (por defecto, unos cinco repartidos)
  xTicks?: number[]
  formatAxis: (value: number) => string
  formatValue: (value: number) => string
  tooltipTitle: (row: Row, index: number) => string
  height?: number
}

const PAD = { left: 54, right: 14, top: 12, bottom: 26 }

const valueOf = (row: Row, key: string) => {
  const value = row[key]
  return typeof value === "number" ? value : null
}

// Gráfico de líneas con relleno opcional. Se dibuja de izquierda a derecha al aparecer y al tocarlo muestra los valores
// del punto más cercano.
const LineAreaChart = ({ data, series, xLabel, xTicks, formatAxis, formatValue, tooltipTitle, height = 230 }: Props) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const progress = useProgress(1100, 0, data)

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)

  const all = series.flatMap((s) => data.map((row) => valueOf(row, s.key))).filter((v): v is number => v !== null)
  const { max, ticks } = niceScale(Math.max(0, ...all))
  const innerW = Math.max(width - PAD.left - PAD.right, 1)
  const innerH = height - PAD.top - PAD.bottom
  const baseline = PAD.top + innerH

  const sx = (i: number) => PAD.left + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2)
  const sy = (v: number) => PAD.top + innerH - (v / max) * innerH

  const labelIndexes =
    xTicks ?? Array.from(new Set([0, 1, 2, 3, 4].map((k) => Math.round((k / 4) * (data.length - 1)))))

  const onPress = (event: GestureResponderEvent) => {
    if (data.length === 0) return
    const x = event.nativeEvent.locationX
    const index = data.length > 1 ? Math.round(((x - PAD.left) / innerW) * (data.length - 1)) : 0
    const next = clamp(index, 0, data.length - 1)
    setSelected((current) => (current === next ? null : next))
  }

  const lastIndexWithValue = (key: string) => {
    for (let i = data.length - 1; i >= 0; i--) if (valueOf(data[i], key) !== null) return i
    return -1
  }

  const lineFor = (key: string) =>
    line<Row>()
      .defined((row) => valueOf(row, key) !== null)
      .x((_, i) => sx(i))
      .y((row) => sy(valueOf(row, key) as number))
      .curve(curveMonotoneX)(data)

  const areaFor = (key: string) =>
    area<Row>()
      .defined((row) => valueOf(row, key) !== null)
      .x((_, i) => sx(i))
      .y0(baseline)
      .y1((row) => sy(valueOf(row, key) as number))
      .curve(curveMonotoneX)(data)

  const selectedRow = selected !== null ? data[selected] : null
  const tooltipRows: TooltipRow[] = selectedRow
    ? series.map((s) => {
        const value = valueOf(selectedRow, s.key)
        return { label: s.label, color: s.color, display: value === null ? null : formatValue(value) }
      })
    : []

  return (
    <View style={{ height }} onLayout={onLayout}>
      {width > 0 && (
        <>
          <Svg width={width} height={height}>
            <Defs>
              <ClipPath id={`clip-${uid}`}>
                <Rect x={0} y={0} width={width * progress} height={height} />
              </ClipPath>
              {series
                .filter((s) => s.area)
                .map((s) => (
                  <LinearGradient key={s.key} id={`wash-${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={s.color} stopOpacity={0.32} />
                    <Stop offset="1" stopColor={s.color} stopOpacity={0} />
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

            {labelIndexes.map((index) => (
              <SvgText fontFamily={chartFont} key={index} x={sx(index)} y={height - 7} fill={colors.textMuted} fontSize={10.5} textAnchor="middle">
                {xLabel(data[index], index)}
              </SvgText>
            ))}

            <G clipPath={`url(#clip-${uid})`}>
              {series.map((s) => (
                <G key={s.key}>
                  {s.area && <Path d={areaFor(s.key) ?? ""} fill={`url(#wash-${uid}-${s.key})`} />}
                  <Path d={lineFor(s.key) ?? ""} stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </G>
              ))}
            </G>

            {progress > 0.98 &&
              selected === null &&
              series
                .filter((s) => s.endDot)
                .map((s) => {
                  const last = lastIndexWithValue(s.key)
                  const value = last >= 0 ? valueOf(data[last], s.key) : null
                  return value === null ? null : <PulseMark key={s.key} cx={sx(last)} cy={sy(value)} color={s.color} />
                })}

            {selected !== null && (
              <G>
                <Line x1={sx(selected)} x2={sx(selected)} y1={PAD.top} y2={baseline} stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
                {series.map((s) => {
                  const value = valueOf(data[selected], s.key)
                  return value === null ? null : (
                    <Circle key={s.key} cx={sx(selected)} cy={sy(value)} r={5} fill={s.color} stroke={chartColors.surface} strokeWidth={2} />
                  )
                })}
              </G>
            )}
          </Svg>

          {/* Capa que recibe el toque. Es un Pressable: si el dedo se desliza en vertical cede el gesto y la pantalla se desplaza */}
          <Pressable
            style={{ position: "absolute", left: 0, top: 0, width, height }}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel="Gráfico. Toca para ver los valores de un punto."
          />

          {selectedRow && selected !== null && (
            <ChartTooltip x={sx(selected)} containerWidth={width} title={tooltipTitle(selectedRow, selected)} rows={tooltipRows} />
          )}
        </>
      )}
    </View>
  )
}

export default LineAreaChart
