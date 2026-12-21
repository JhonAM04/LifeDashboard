import { StyleSheet, View } from "react-native"
import { KINDS, KIND_TITLES, dayTotals, describeEvents, longDate } from "../../Utils/Calendar"
import { formatMoney } from "../../Utils/Format"
import { colors, fontSize } from "../../theme"
import type { CalendarEvent, CalendarKind } from "../../types/api"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Text from "../AppText"

const kinds = KINDS as Record<CalendarKind, { label: string; color: string }>
const titles = KIND_TITLES as Record<CalendarKind, string>
const totalsOf = dayTotals as (events: CalendarEvent[]) => { spent: number; received: number }

type Tone = "success" | "warning" | "danger" | "neutral"

const TONES: Record<Tone, { color: string; border: string; fill: string }> = {
  success: { color: "#a7f3d0", border: "rgba(110,231,183,0.3)", fill: "rgba(16,185,129,0.15)" },
  warning: { color: "#fde68a", border: "rgba(252,211,77,0.3)", fill: "rgba(250,178,25,0.15)" },
  danger: { color: "#fecdd3", border: "rgba(253,164,175,0.3)", fill: "rgba(244,63,94,0.15)" },
  neutral: { color: "rgba(255,255,255,0.7)", border: "rgba(255,255,255,0.2)", fill: "rgba(255,255,255,0.05)" },
}

const Pill = ({ label, tone }: { label: string; tone: Tone }) => (
  <View style={[styles.pill, { borderColor: TONES[tone].border, backgroundColor: TONES[tone].fill }]}>
    <Text style={[styles.pillText, { color: TONES[tone].color }]}>{label}</Text>
  </View>
)

// Los ingresos suman; el resto (gastos y cobros de suscripciones) resta.
const signed = (event: CalendarEvent) => (event.type === "income" ? `+${formatMoney(event.amount ?? 0)}` : formatMoney(-(event.amount ?? 0)))

const EventRow = ({ event }: { event: CalendarEvent }) => (
  <View style={styles.row}>
    {/* El color identifica el tipo; el texto de arriba lo repite para que no dependa solo del color */}
    <View style={[styles.bar, { backgroundColor: kinds[event.kind].color }]} />
    <View style={styles.body}>
      <Text style={styles.kind}>{titles[event.kind]}</Text>
      <Text style={[styles.title, event.done && styles.titleDone]}>{event.title}</Text>
      {!!event.detail && <Text style={styles.detail}>{event.detail}</Text>}
      {!!event.note && (
        <Text style={styles.note} numberOfLines={2}>
          {event.note}
        </Text>
      )}
    </View>
    <View style={styles.side}>
      {event.amount != null && <Text style={styles.amount}>{signed(event)}</Text>}
      {event.status && <Pill label={event.status.label} tone={event.status.tone} />}
    </View>
  </View>
)

type Props = { date: string; events: CalendarEvent[]; today: string }

// Lo que pasa el día seleccionado, debajo del calendario. events: ya ordenados por tipo.
const DayDetail = ({ date, events, today }: Props) => {
  const { spent, received } = totalsOf(events)

  return (
    <GlassCard padding={16}>
      <Text style={styles.eyebrow}>{date === today ? "Hoy" : date < today ? "Día pasado" : "Día próximo"}</Text>
      <Text style={styles.heading}>{longDate(date)}</Text>
      <Text style={styles.summary}>{describeEvents(events)}</Text>

      {(spent > 0 || received > 0) && (
        <View style={styles.totals}>
          {received > 0 && <Pill label={`Recibido ${formatMoney(received)}`} tone="success" />}
          {spent > 0 && <Pill label={`Gastado ${formatMoney(spent)}`} tone="neutral" />}
        </View>
      )}

      {events.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Icon name="calendar" size={24} color={colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>Nada registrado este día</Text>
          <Text style={styles.emptyText}>Aquí aparecerán tus tareas, gastos, ingresos y suscripciones.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {events.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </View>
      )}
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.xs },
  heading: { color: colors.text, fontSize: fontSize.xl, fontWeight: "700", marginTop: 2 },
  summary: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 4 },
  totals: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  list: { gap: 8, marginTop: 14 },
  row: {
    flexDirection: "row",
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 12,
  },
  bar: { width: 5, borderRadius: 3 },
  body: { flex: 1, minWidth: 0 },
  kind: { color: colors.textMuted, fontSize: fontSize.xs },
  title: { color: colors.text, fontSize: fontSize.md, fontWeight: "600", marginTop: 2 },
  titleDone: { color: "rgba(255,255,255,0.45)", textDecorationLine: "line-through" },
  detail: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 2 },
  note: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 4 },
  side: { alignItems: "flex-end", gap: 6 },
  amount: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  empty: { alignItems: "center", paddingVertical: 26 },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  emptyTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", marginTop: 12 },
  emptyText: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 4, textAlign: "center" },
})

export default DayDetail
