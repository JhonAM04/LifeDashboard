import { useEffect, useRef, useState } from "react"
import { Pressable, ScrollView, StyleSheet, View } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { monthName, monthShort } from "../Utils/Dashboard"
import { todayString } from "../Utils/Dates"
import { formatDate } from "../Utils/Format"
import { colors, fontSize, gradients, radius } from "../theme"
import Icon from "./Icon"
import Text from "./AppText"

type Props = {
  label: string
  hint?: string
  // "YYYY-MM-DD" o "" cuando no hay fecha
  value: string
  onChange: (value: string) => void
  placeholder?: string
  // Permite dejar el campo sin fecha
  clearable?: boolean
  // Fecha mínima / máxima elegible ("YYYY-MM-DD")
  min?: string
  max?: string
}

type Mode = "days" | "months" | "years"

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"]
const YEAR_ROW = 44
const YEARS_VIEW = 220

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const pad = (n: number) => String(n).padStart(2, "0")
const toKey = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`

// Calendario del mes, con la semana empezando en lunes. null = hueco antes del día 1.
const buildMonth = (year: number, month: number) => {
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const days = new Date(year, month, 0).getDate()
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

const viewOf = (date: string) => ({ year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)) })

// Campo de fecha con el calendario desplegado debajo (sin selectores nativos, así se ve igual en todas partes).
// Tocar el mes y el año del título permite saltar de año y de mes, útil para fechas lejanas como un cumpleaños.
const DateField = ({ label, hint, value, onChange, placeholder = "Elegir fecha", clearable = false, min, max }: Props) => {
  const today = todayString()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>("days")
  const [view, setView] = useState(() => viewOf(value || today))
  const yearsScroll = useRef<ScrollView>(null)

  const minYear = min ? Number(min.slice(0, 4)) : 1920
  const maxYear = max ? Number(max.slice(0, 4)) : Number(today.slice(0, 4)) + 10
  const years = Array.from({ length: Math.max(maxYear - minYear + 1, 1) }, (_, i) => maxYear - i)

  // Al abrir la lista de años, se deja a la vista el año que se está mirando
  useEffect(() => {
    if (mode !== "years") return
    const row = Math.floor(years.indexOf(view.year) / 4)
    yearsScroll.current?.scrollTo({ y: Math.max(row - 1, 0) * YEAR_ROW, animated: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  const shift = (delta: number) =>
    setView(({ year, month }) => {
      const d = new Date(year, month - 1 + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() + 1 }
    })

  const pick = (key: string) => {
    onChange(key)
    setOpen(false)
  }

  const toggle = () => {
    if (!open) {
      setView(viewOf(value || today))
      setMode("days")
    }
    setOpen((o) => !o)
  }

  const cells = buildMonth(view.year, view.month)
  const blocked = (key: string) => (min != null && key < min) || (max != null && key > max)
  // Un mes se puede elegir si algún día suyo entra en el rango
  const monthBlocked = (year: number, month: number) =>
    (min != null && toKey(year, month, new Date(year, month, 0).getDate()) < min) || (max != null && toKey(year, month, 1) > max)

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {hint ? <Text style={styles.hint}>{`  ${hint}`}</Text> : null}
      </Text>

      <Pressable onPress={toggle} style={[styles.box, open && styles.boxOpen]} accessibilityRole="button" accessibilityLabel={label}>
        <Icon name="calendar" size={18} color={open ? colors.text : colors.textMuted} />
        <Text style={[styles.value, !value && styles.placeholder]}>{value ? formatDate(value) : placeholder}</Text>
        {clearable && !!value && (
          <Pressable onPress={() => onChange("")} hitSlop={10} accessibilityLabel="Quitar fecha" style={styles.clear}>
            <Icon name="x" size={16} color={colors.textMuted} />
          </Pressable>
        )}
        <Icon name={open ? "chevronDown" : "chevronRight"} size={16} color={colors.textMuted} />
      </Pressable>

      {open && (
        <View style={styles.calendar}>
          <View style={styles.monthRow}>
            <Pressable
              onPress={() => (mode === "days" ? shift(-1) : setView((v) => ({ ...v, year: v.year - 1 })))}
              disabled={mode === "years"}
              hitSlop={8}
              accessibilityLabel={mode === "days" ? "Mes anterior" : "Año anterior"}
              style={[styles.nav, mode === "years" && styles.navHidden]}
            >
              <Icon name="chevronLeft" size={18} color={colors.text} />
            </Pressable>

            <View style={styles.titles}>
              <Pressable onPress={() => setMode(mode === "months" ? "days" : "months")} hitSlop={6} accessibilityLabel="Elegir mes">
                <Text style={[styles.monthTitle, mode === "months" && styles.titleActive]}>{capitalize(monthName(view.month))}</Text>
              </Pressable>
              <Pressable onPress={() => setMode(mode === "years" ? "days" : "years")} hitSlop={6} accessibilityLabel="Elegir año">
                <Text style={[styles.monthTitle, mode === "years" && styles.titleActive]}>{view.year}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => (mode === "days" ? shift(1) : setView((v) => ({ ...v, year: v.year + 1 })))}
              disabled={mode === "years"}
              hitSlop={8}
              accessibilityLabel={mode === "days" ? "Mes siguiente" : "Año siguiente"}
              style={[styles.nav, mode === "years" && styles.navHidden]}
            >
              <Icon name="chevronRight" size={18} color={colors.text} />
            </Pressable>
          </View>

          {mode === "years" && (
            <ScrollView ref={yearsScroll} style={styles.years} nestedScrollEnabled showsVerticalScrollIndicator={false}>
              <View style={styles.yearGrid}>
                {years.map((year) => (
                  <Pressable
                    key={year}
                    style={styles.yearCell}
                    onPress={() => {
                      setView((v) => ({ ...v, year }))
                      setMode("months")
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: year === view.year }}
                  >
                    <Text style={[styles.pick, year === view.year && styles.pickSelected]}>{year}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}

          {mode === "months" && (
            <View style={styles.monthGrid}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
                const disabled = monthBlocked(view.year, month)
                return (
                  <Pressable
                    key={month}
                    style={styles.monthCell}
                    disabled={disabled}
                    onPress={() => {
                      setView((v) => ({ ...v, month }))
                      setMode("days")
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={capitalize(monthName(month))}
                    accessibilityState={{ selected: month === view.month, disabled }}
                  >
                    <Text style={[styles.pick, month === view.month && styles.pickSelected, disabled && styles.dayDisabled]}>{monthShort(month)}</Text>
                  </Pressable>
                )
              })}
            </View>
          )}

          {mode === "days" && (
            <>
              <View style={styles.week}>
                {WEEKDAYS.map((d, i) => (
                  <Text key={i} style={styles.weekday}>
                    {d}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {cells.map((day, i) => {
                  if (day === null) return <View key={i} style={styles.cell} />
                  const key = toKey(view.year, view.month, day)
                  const selected = key === value
                  const disabled = blocked(key)
                  return (
                    <Pressable
                      key={i}
                      style={styles.cell}
                      disabled={disabled}
                      onPress={() => pick(key)}
                      accessibilityRole="button"
                      accessibilityLabel={formatDate(key)}
                      accessibilityState={{ selected, disabled }}
                    >
                      <View style={[styles.day, key === today && styles.dayToday, selected && styles.daySelected]}>
                        {selected && <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
                        <Text style={[styles.dayText, disabled && styles.dayDisabled, selected && styles.dayTextSelected]}>{day}</Text>
                      </View>
                    </Pressable>
                  )
                })}
              </View>
            </>
          )}

          <View style={styles.footer}>
            <Pressable onPress={() => !blocked(today) && pick(today)} hitSlop={8} disabled={blocked(today)} style={blocked(today) && styles.dayDisabled}>
              <Text style={styles.footerLink}>Hoy</Text>
            </Pressable>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Text style={styles.footerMuted}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  )
}

const CELL = `${100 / 7}%` as const

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  hint: { color: colors.textFaint, fontWeight: "400", fontSize: fontSize.xs },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: colors.glassFill,
    paddingHorizontal: 14,
  },
  boxOpen: { borderColor: "rgba(255,255,255,0.55)", backgroundColor: "rgba(255,255,255,0.15)" },
  value: { flex: 1, color: colors.text, fontSize: fontSize.md },
  placeholder: { color: colors.textFaint },
  clear: { padding: 2 },
  calendar: {
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: "rgba(0,0,0,0.22)",
    padding: 12,
    gap: 8,
  },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titles: { flexDirection: "row", alignItems: "center", gap: 8 },
  monthTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", paddingVertical: 4, paddingHorizontal: 6, borderRadius: 8 },
  titleActive: { color: colors.violetSoft },
  nav: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glassSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  navHidden: { opacity: 0 },
  years: { height: YEARS_VIEW },
  yearGrid: { flexDirection: "row", flexWrap: "wrap" },
  yearCell: { width: "25%", height: YEAR_ROW, alignItems: "center", justifyContent: "center" },
  monthGrid: { flexDirection: "row", flexWrap: "wrap" },
  monthCell: { width: "25%", height: 52, alignItems: "center", justifyContent: "center" },
  pick: { color: "rgba(255,255,255,0.85)", fontSize: fontSize.md, fontWeight: "600" },
  pickSelected: { color: colors.text, fontWeight: "800", textDecorationLine: "underline" },
  week: { flexDirection: "row" },
  weekday: { width: CELL, textAlign: "center", color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: CELL, aspectRatio: 1, alignItems: "center", justifyContent: "center" },
  day: { width: "86%", aspectRatio: 1, borderRadius: 999, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  dayToday: { borderWidth: 1, borderColor: "rgba(255,255,255,0.45)" },
  daySelected: { borderWidth: 0 },
  dayText: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.sm, fontWeight: "500" },
  dayTextSelected: { color: colors.text, fontWeight: "800" },
  dayDisabled: { color: colors.textFaint, opacity: 0.45 },
  footer: { flexDirection: "row", justifyContent: "space-between", paddingTop: 2 },
  footerLink: { color: colors.violetSoft, fontSize: fontSize.sm, fontWeight: "700" },
  footerMuted: { color: colors.textMuted, fontSize: fontSize.sm },
})

export default DateField
