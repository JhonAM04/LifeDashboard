import { StyleSheet, View } from "react-native"
import Sparkline from "../charts/Sparkline"
import { formatDelta } from "../Utils/Format"
import { colors, fontSize } from "../theme"
import GlassCard from "./GlassCard"
import Icon, { IconName } from "./Icon"
import Text from "./AppText"

type Props = {
  label: string
  value: string
  // Variación en % contra el periodo de comparación (null si no hay base)
  delta: number | null
  deltaLabel: string
  // Si subir es bueno (ingresos) o malo (gastos): decide el color de la variación
  upIsGood?: boolean
  trend: number[]
  color: string
  icon: IconName
}

// Indicador: valor, variación contra un periodo con nombre y un mini gráfico de los últimos 12 meses.
const StatCard = ({ label, value, delta, deltaLabel, upIsGood = true, trend, color, icon }: Props) => {
  const isGood = delta !== null && delta >= 0 === upIsGood

  return (
    <GlassCard padding={18}>
      <View style={styles.head}>
        <View style={[styles.chip, { backgroundColor: `${color}66` }]}>
          <Icon name={icon} size={20} color={colors.text} />
        </View>
        <Text style={styles.label}>{label}</Text>
      </View>

      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>

      <View style={styles.foot}>
        <View style={styles.delta}>
          {delta !== null && (
            <View style={styles.deltaRow}>
              <Icon name={delta >= 0 ? "arrowUp" : "arrowDown"} size={14} color={isGood ? colors.emeraldSoft : colors.roseSoft} />
              <Text style={[styles.deltaValue, { color: isGood ? colors.emeraldSoft : colors.roseSoft }]}>{formatDelta(delta)}</Text>
            </View>
          )}
          {delta !== null && <Text style={styles.deltaLabel}>{deltaLabel}</Text>}
        </View>
        <Sparkline values={trend} color={color} />
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  chip: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { color: colors.textSecondary, fontSize: fontSize.md, fontWeight: "600", flex: 1 },
  value: { color: colors.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5, marginTop: 14 },
  foot: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginTop: 4, gap: 12 },
  delta: { flex: 1, gap: 2, paddingBottom: 4 },
  deltaRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  deltaValue: { fontSize: fontSize.sm, fontWeight: "700" },
  deltaLabel: { color: colors.textMuted, fontSize: fontSize.xs },
})

export default StatCard
