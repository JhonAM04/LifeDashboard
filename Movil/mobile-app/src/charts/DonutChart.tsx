import { useId } from "react"
import { StyleSheet, View } from "react-native"
import Svg, { Defs, G, LinearGradient, Path, Stop } from "react-native-svg"
import { arc, pie, PieArcDatum } from "d3-shape"
import { colors, fontSize } from "../theme"
import { lighten } from "./scale"
import { useProgress } from "./useProgress"
import Text from "../components/AppText"

export type DonutItem = { key: string; label: string; value: number; color: string }

type Props = {
  items: DonutItem[]
  size?: number
  // Texto del centro: cifra grande y leyenda pequeña
  centerBig: string
  centerSmall: string
  activeKey: string | null
}

const PAD_ANGLE = 0.045

// Dona: cada segmento se abre desde las 12 en punto al aparecer. El segmento activo (elegido en la leyenda) sobresale.
const DonutChart = ({ items, size = 190, centerBig, centerSmall, activeKey }: Props) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const progress = useProgress(1000, 0, items)

  const outer = size / 2 - 6
  const inner = outer * 0.68
  const arcs = pie<DonutItem>()
    .value((d) => d.value)
    .sort(null)
    .padAngle(PAD_ANGLE)(items)

  const build = (datum: PieArcDatum<DonutItem>, active: boolean) =>
    arc<PieArcDatum<DonutItem>>()
      .innerRadius(inner)
      .outerRadius(active ? outer + 6 : outer)
      .cornerRadius(4)({ ...datum, endAngle: datum.startAngle + (datum.endAngle - datum.startAngle) * progress }) ?? ""

  return (
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size}>
        <Defs>
          {items.map((item) => (
            <LinearGradient key={item.key} id={`seg-${uid}-${item.key}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={lighten(item.color, 0.35)} />
              <Stop offset="1" stopColor={item.color} />
            </LinearGradient>
          ))}
        </Defs>
        <G x={size / 2} y={size / 2}>
          {arcs.map((datum) => (
            <Path
              key={datum.data.key}
              d={build(datum, datum.data.key === activeKey)}
              fill={`url(#seg-${uid}-${datum.data.key})`}
              opacity={activeKey === null || datum.data.key === activeKey ? 1 : 0.5}
            />
          ))}
        </G>
      </Svg>

      <View pointerEvents="none" style={styles.center}>
        <Text style={styles.big}>{centerBig}</Text>
        <Text style={styles.small}>{centerSmall}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  center: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  big: { color: colors.text, fontSize: 34, fontWeight: "800", letterSpacing: -0.5 },
  small: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 2 },
})

export default DonutChart
