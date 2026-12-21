import { StyleSheet, View } from "react-native"
import { colors, fontSize } from "../theme"
import { clamp } from "./scale"
import Text from "../components/AppText"

export type TooltipRow = { label: string; color: string; display: string | null }

const TIP_WIDTH = 176

// Lectura de los valores del punto elegido: el valor en fuerte y el nombre en secundario, con un trazo del color de la serie.
// x es el centro del punto dentro del gráfico; el cuadro se mantiene dentro de containerWidth.
const ChartTooltip = ({ x, containerWidth, title, rows }: { x: number; containerWidth: number; title?: string; rows: TooltipRow[] }) => {
  const visible = rows.filter((row) => row.display !== null)
  if (visible.length === 0) return null

  const left = clamp(x - TIP_WIDTH / 2, 4, Math.max(4, containerWidth - TIP_WIDTH - 4))

  return (
    <View pointerEvents="none" style={[styles.tip, { left, width: TIP_WIDTH }]}>
      {!!title && <Text style={styles.title}>{title}</Text>}
      {visible.map((row) => (
        <View key={row.label} style={styles.row}>
          <View style={[styles.key, { backgroundColor: row.color }]} />
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.value}>{row.display}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  tip: {
    position: "absolute",
    top: 0,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(2,6,23,0.9)",
    zIndex: 5,
  },
  title: { color: colors.textSecondary, fontSize: fontSize.xs },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  key: { width: 12, height: 3, borderRadius: 2 },
  label: { flex: 1, color: colors.textSecondary, fontSize: fontSize.xs },
  value: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
})

export default ChartTooltip
