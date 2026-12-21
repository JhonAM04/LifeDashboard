import { Pressable, StyleSheet, View } from "react-native"
import { KINDS, WEEKDAYS_SHORT, dayMarks, describeEvents, longDate } from "../../Utils/Calendar"
import { chartColors, colors, fontSize } from "../../theme"
import type { CalendarCell, CalendarEvent, CalendarKind } from "../../types/api"
import Text from "../AppText"

type Props = {
  grid: CalendarCell[]
  eventsByDate: Record<string, CalendarEvent[]>
  selected: string
  today: string
  loading: boolean
  onSelect: (date: string) => void
}

const kinds = KINDS as Record<CalendarKind, { label: string; color: string }>
const marksOf = dayMarks as (events: CalendarEvent[]) => { kind: CalendarKind; count: number; muted: boolean }[]

// Cuadrícula del mes. Las celdas llevan un fondo oscuro (el de la paleta validada) para que las rayitas se lean sobre cualquier
// zona del fondo animado. Cada día muestra una rayita por tipo de movimiento (en orden fijo) y es un botón que selecciona el día.
const CalendarGrid = ({ grid, eventsByDate, selected, today, loading, onSelect }: Props) => {
  const weeks = Array.from({ length: grid.length / 7 }, (_, i) => grid.slice(i * 7, i * 7 + 7))

  return (
    <View style={[styles.grid, loading && styles.loading]}>
      <View style={styles.week}>
        {WEEKDAYS_SHORT.map((name: string) => (
          <Text key={name} style={styles.weekday}>
            {name[0]}
          </Text>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={week[0].date} style={styles.week}>
          {week.map((cell) => {
            const events = eventsByDate[cell.date] ?? []
            const isSelected = cell.date === selected
            const isToday = cell.date === today

            return (
              <Pressable
                key={cell.date}
                onPress={() => onSelect(cell.date)}
                accessibilityRole="button"
                accessibilityLabel={`${longDate(cell.date)}: ${describeEvents(events)}`}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.cell,
                  isSelected && styles.cellSelected,
                  !cell.inMonth && styles.cellOutside,
                  pressed && styles.cellPressed,
                ]}
              >
                <View style={[styles.dayBubble, isToday && styles.dayBubbleToday]}>
                  <Text style={styles.dayText}>{cell.day}</Text>
                </View>
                <View style={styles.marks}>
                  {marksOf(events).map(({ kind, muted }) => (
                    <View key={kind} style={[styles.mark, { backgroundColor: kinds[kind].color }, muted && styles.markMuted]} />
                  ))}
                </View>
              </Pressable>
            )
          })}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { gap: 4 },
  loading: { opacity: 0.55 },
  week: { flexDirection: "row", gap: 4 },
  weekday: { flex: 1, textAlign: "center", color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "600", paddingBottom: 4 },
  cell: {
    flex: 1,
    height: 58,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(28,22,54,0.8)", // chartColors.surface con algo de transparencia
    paddingHorizontal: 3,
    paddingTop: 3,
    paddingBottom: 5,
  },
  cellSelected: { borderColor: "rgba(255,255,255,0.75)", backgroundColor: "#2b2257" },
  cellOutside: { opacity: 0.45 },
  cellPressed: { backgroundColor: "#241c47" },
  dayBubble: { minWidth: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  dayBubbleToday: { backgroundColor: chartColors.tasksCreated },
  dayText: { color: "rgba(255,255,255,0.88)", fontSize: fontSize.xs, fontWeight: "700" },
  marks: { marginTop: "auto", gap: 2 },
  mark: { height: 3, borderRadius: 2 },
  markMuted: { opacity: 0.4 },
})

export default CalendarGrid
