import { useEffect, useRef, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"
import { useIsFocused } from "@react-navigation/native"
import Button from "../components/Button"
import CalendarGrid from "../components/calendar/CalendarGrid"
import CalendarLegend from "../components/calendar/CalendarLegend"
import DayDetail from "../components/calendar/DayDetail"
import MonthPicker from "../components/calendar/MonthPicker"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Screen from "../components/Screen"
import useCalendar from "../Hooks/UseCalendar"
import { monthTitle, parseDate } from "../Utils/Calendar"
import { colors, fontSize } from "../theme"
import type { CalendarState } from "../types/api"
import Text from "../components/AppText"

const CalendarScreen = () => {
  const calendar = useCalendar() as CalendarState
  const [pickerOpen, setPickerOpen] = useState(false)
  const { cursor, today, selected, undatedTasks, reload } = calendar

  // Las pestañas visitadas siguen montadas: al volver a esta, se pide todo otra vez por si se cambió algo en Tareas o Finanzas.
  const focused = useIsFocused()
  const wasFocused = useRef(focused)
  useEffect(() => {
    if (focused && !wasFocused.current) reload()
    wasFocused.current = focused
  }, [focused, reload])

  const now = parseDate(today) as { year: number; month: number; day: number }
  const showToday = cursor.year !== now.year || cursor.month !== now.month || selected !== today

  const pickMonth = (target: { year: number; month: number }) => {
    calendar.goTo(target)
    setPickerOpen(false)
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={calendar.refreshing} onRefresh={reload} tintColor={colors.text} />}>
      <View>
        <Text style={styles.eyebrow}>Tus tareas, gastos, ingresos y suscripciones, día por día</Text>
        <Text style={styles.title}>Calendario</Text>
      </View>

      {!!calendar.error && (
        <View style={styles.error} accessibilityRole="alert">
          <Text style={styles.errorText}>{`No se pudo cargar todo el calendario. ${calendar.error}`}</Text>
          <Button title={calendar.refreshing ? "Reintentando..." : "Reintentar"} variant="ghost" compact disabled={calendar.refreshing} onPress={reload} />
        </View>
      )}

      <GlassCard padding={12}>
        <View style={styles.nav}>
          <Pressable onPress={calendar.goPrev} accessibilityLabel="Mes anterior" hitSlop={6} style={styles.round}>
            <Icon name="chevronLeft" size={20} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() => setPickerOpen((open) => !open)}
            accessibilityLabel="Elegir mes y año"
            accessibilityState={{ expanded: pickerOpen }}
            style={styles.monthButton}
          >
            <Text style={styles.monthTitle}>{monthTitle(cursor)}</Text>
            <View style={pickerOpen && styles.flipped}>
              <Icon name="chevronDown" size={16} color={colors.textMuted} />
            </View>
          </Pressable>

          <Pressable onPress={calendar.goNext} accessibilityLabel="Mes siguiente" hitSlop={6} style={styles.round}>
            <Icon name="chevronRight" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        {showToday && (
          <View style={styles.todayRow}>
            <Button
              title="Hoy"
              variant="ghost"
              compact
              onPress={() => {
                calendar.goToday()
                setPickerOpen(false)
              }}
            />
          </View>
        )}

        {pickerOpen && <MonthPicker cursor={cursor} today={today} onPick={pickMonth} />}

        <CalendarGrid
          grid={calendar.grid}
          eventsByDate={calendar.eventsByDate}
          selected={selected}
          today={today}
          loading={calendar.loading}
          onSelect={calendar.selectDay}
        />

        <View style={styles.legend}>
          <CalendarLegend />
          {undatedTasks > 0 && (
            <Text style={styles.undated}>
              {`${undatedTasks === 1 ? "1 tarea pendiente no tiene" : `${undatedTasks} tareas pendientes no tienen`} fecha de vencimiento y no aparece${undatedTasks === 1 ? "" : "n"} aquí.`}
            </Text>
          )}
        </View>
      </GlassCard>

      <DayDetail date={selected} events={calendar.selectedEvents} today={today} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  error: { gap: 10, borderRadius: 16, borderWidth: 1, borderColor: "rgba(253,164,175,0.3)", backgroundColor: "rgba(244,63,94,0.15)", padding: 14 },
  errorText: { color: colors.roseSoft, fontSize: fontSize.sm },
  nav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.hairline, backgroundColor: "rgba(255,255,255,0.05)" },
  monthButton: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  monthTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  flipped: { transform: [{ rotate: "180deg" }] },
  todayRow: { alignItems: "center", marginBottom: 12 },
  legend: { gap: 8, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)" },
  undated: { color: colors.textFaint, fontSize: fontSize.xs },
})

export default CalendarScreen
