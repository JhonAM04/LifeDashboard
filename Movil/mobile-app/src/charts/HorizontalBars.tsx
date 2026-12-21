import { StyleSheet, View } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { colors, fontSize } from "../theme"
import { lighten } from "./scale"
import { useProgress } from "./useProgress"
import Text from "../components/AppText"

export type BarRow = { key: string; label: string; value: number; share: number }

type Props = {
  rows: BarRow[]
  color: string
  formatValue: (value: number) => string
}

// Una barra por fila, con el nombre, el monto y el porcentaje del total. Todas llevan el mismo color
// (es una sola serie) y crecen de izquierda a derecha al aparecer.
const HorizontalBars = ({ rows, color, formatValue }: Props) => {
  const progress = useProgress(900, 0, rows)
  const max = Math.max(...rows.map((r) => r.value), 1)

  return (
    <View style={styles.list}>
      {rows.map((row) => (
        <View key={row.key} style={styles.row} accessible accessibilityLabel={`${row.label}: ${formatValue(row.value)}, ${row.share.toFixed(0)} por ciento del total`}>
          <View style={styles.top}>
            <Text style={styles.label} numberOfLines={1}>
              {row.label}
            </Text>
            <Text style={styles.value}>
              {formatValue(row.value)}
              <Text style={styles.share}>{`  ${row.share.toFixed(0)} %`}</Text>
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fillBox, { width: `${(row.value / max) * 100 * progress}%` }]}>
              <LinearGradient
                colors={[color, lighten(color, 0.4)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  list: { gap: 14 },
  row: { gap: 7 },
  top: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  label: { flex: 1, color: "rgba(255,255,255,0.88)", fontSize: fontSize.md },
  value: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  share: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "500" },
  track: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  fillBox: { height: 8, borderRadius: 4, overflow: "hidden" },
})

export default HorizontalBars
