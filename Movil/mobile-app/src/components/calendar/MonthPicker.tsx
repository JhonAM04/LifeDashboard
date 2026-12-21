import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { MAX_YEAR, MIN_YEAR, MONTH_SHORT, parseDate } from "../../Utils/Calendar"
import { colors, fontSize } from "../../theme"
import Icon from "../Icon"
import Text from "../AppText"

type Month = { year: number; month: number }

type Props = {
  cursor: Month // mes visible
  today: string
  onPick: (target: Month) => void
}

// Salto rápido a cualquier mes de cualquier año.
const MonthPicker = ({ cursor, today, onPick }: Props) => {
  const [year, setYear] = useState(cursor.year)
  const now = parseDate(today) as Month & { day: number }

  return (
    <View style={styles.box}>
      <View style={styles.yearRow}>
        <Pressable
          onPress={() => setYear((y) => y - 1)}
          disabled={year <= MIN_YEAR}
          accessibilityLabel="Año anterior"
          hitSlop={8}
          style={[styles.arrow, year <= MIN_YEAR && styles.arrowDisabled]}
        >
          <Icon name="chevronLeft" size={18} color={colors.textSecondary} />
        </Pressable>
        <Text style={styles.year}>{year}</Text>
        <Pressable
          onPress={() => setYear((y) => y + 1)}
          disabled={year >= MAX_YEAR}
          accessibilityLabel="Año siguiente"
          hitSlop={8}
          style={[styles.arrow, year >= MAX_YEAR && styles.arrowDisabled]}
        >
          <Icon name="chevronRight" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.months}>
        {(MONTH_SHORT as string[]).map((label, month) => {
          const isVisible = year === cursor.year && month === cursor.month
          const isCurrent = year === now.year && month === now.month

          return (
            <Pressable
              key={label}
              onPress={() => onPick({ year, month })}
              accessibilityRole="button"
              accessibilityState={{ selected: isVisible }}
              style={[styles.month, isCurrent && styles.monthCurrent, isVisible && styles.monthVisible]}
            >
              <Text style={[styles.monthText, isVisible && styles.monthTextVisible]}>{label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, borderWidth: 1, borderColor: colors.hairline, backgroundColor: "rgba(0,0,0,0.2)", padding: 12, marginBottom: 12 },
  yearRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 10 },
  arrow: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  arrowDisabled: { opacity: 0.35 },
  year: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  month: {
    width: "22.5%",
    flexGrow: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingVertical: 10,
    alignItems: "center",
  },
  monthCurrent: { borderColor: "rgba(196,181,253,0.5)", backgroundColor: "rgba(139,92,246,0.15)" },
  monthVisible: { borderColor: "rgba(255,255,255,0.6)", backgroundColor: "rgba(255,255,255,0.2)" },
  monthText: { color: "rgba(255,255,255,0.75)", fontSize: fontSize.sm, fontWeight: "600" },
  monthTextVisible: { color: colors.text },
})

export default MonthPicker
