import { StyleSheet, View } from "react-native"
import { KINDS, KIND_ORDER } from "../../Utils/Calendar"
import { colors, fontSize } from "../../theme"
import type { CalendarKind } from "../../types/api"
import Text from "../AppText"

const kinds = KINDS as Record<CalendarKind, { label: string; color: string }>

// Qué color es cada tipo de movimiento. Las rayitas siguen este mismo orden dentro de cada día.
const CalendarLegend = () => (
  <View style={styles.legend} accessibilityLabel="Leyenda de colores">
    {(KIND_ORDER as CalendarKind[]).map((kind) => (
      <View key={kind} style={styles.item}>
        <View style={[styles.swatch, { backgroundColor: kinds[kind].color }]} />
        <Text style={styles.label}>{kinds[kind].label}</Text>
      </View>
    ))}
  </View>
)

const styles = StyleSheet.create({
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 7 },
  swatch: { width: 18, height: 4, borderRadius: 2 },
  label: { color: colors.textSecondary, fontSize: fontSize.xs },
})

export default CalendarLegend
