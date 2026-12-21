import { StyleSheet, View } from "react-native"
import { HORIZONS } from "../../Utils/Budget"
import { formatMoney } from "../../Utils/Format"
import { chartColors, colors, fontSize } from "../../theme"
import type { BudgetMonth, BudgetProjection, BudgetState, BudgetVerdict } from "../../types/api"
import Text from "../AppText"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Segmented from "../Segmented"

const TONES = {
  success: { box: { borderColor: "rgba(110,231,183,0.35)", backgroundColor: "rgba(16,185,129,0.16)" }, icon: { backgroundColor: "rgba(16,185,129,0.35)" } },
  danger: { box: { borderColor: "rgba(253,164,175,0.35)", backgroundColor: "rgba(244,63,94,0.16)" }, icon: { backgroundColor: "rgba(244,63,94,0.35)" } },
}

const HORIZON_OPTIONS = HORIZONS.map((months: number) => ({ value: String(months), label: `${months} meses` }))

// Veredicto: la respuesta a "¿me alcanza?" (el ícono y el texto lo dicen, no solo el color)
const Verdict = ({ verdict }: { verdict: BudgetVerdict }) => {
  const tone = TONES[verdict.tone]
  return (
    <View style={[styles.verdict, tone.box]} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <View style={[styles.verdictIcon, tone.icon]}>
        <Icon name={verdict.icon} size={20} color={colors.text} />
      </View>
      <View style={styles.verdictText}>
        <Text style={styles.verdictTitle}>{verdict.title}</Text>
        <Text style={styles.verdictDetail}>{verdict.detail}</Text>
      </View>
    </View>
  )
}

// La versión chica del veredicto, que queda fija arriba de la pantalla mientras se desplaza: la respuesta siempre a la vista.
export const VerdictStrip = ({ verdict, projection }: { verdict: BudgetVerdict; projection: BudgetProjection }) => {
  const tone = TONES[verdict.tone]
  const { summary, months } = projection
  const diff = Math.round((summary.endAfter - summary.endBefore) * 100) / 100
  const compare = summary.activeCount > 0 && diff !== 0

  return (
    <View style={[styles.strip, tone.box]} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <View style={[styles.stripIcon, tone.icon]}>
        <Icon name={verdict.icon} size={16} color={colors.text} />
      </View>
      <View style={styles.stripText}>
        <Text style={styles.stripTitle} numberOfLines={1}>
          {verdict.title}
        </Text>
        <Text style={styles.stripDetail} numberOfLines={1} adjustsFontSizeToFit>
          {`Fin de ${months[0].label.toLowerCase()}: ${formatMoney(summary.endAfter)}${compare ? ` (${diff > 0 ? "+" : "−"}${formatMoney(Math.abs(diff))})` : ""}`}
        </Text>
      </View>
    </View>
  )
}

// La escala común de las barras: del menor saldo (o 0) al mayor (o 0), con el cero marcado
const scaleOf = (months: BudgetMonth[]) => {
  const values = months.flatMap((m) => [m.before, m.after, 0])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  return { span, zero: (-min / span) * 100, hasNegative: min < 0 }
}

type Scale = ReturnType<typeof scaleOf>

// Posición de una barra: parte del cero y se extiende a la derecha (saldo a favor) o a la izquierda (en rojo)
const barStyle = (value: number, scale: Scale) => {
  const width = Math.max((Math.abs(value) / scale.span) * 100, value === 0 ? 0 : 0.8)
  const left = value >= 0 ? scale.zero : scale.zero - width
  return { left: `${left}%` as `${number}%`, width: `${width}%` as `${number}%` }
}

const Row = ({ month, scale, compare }: { month: BudgetMonth; scale: Scale; compare: boolean }) => {
  const red = month.after < 0
  const changed = compare && month.before !== month.after
  const label = month.offset === 0 ? `${month.long} · fin de mes` : month.long

  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${formatMoney(month.after)}${changed ? `, antes ${formatMoney(month.before)}` : ""}${red ? ", en rojo" : ""}`}>
      <View style={styles.rowHead}>
        <Text style={styles.rowLabel}>{label}</Text>
        <View style={styles.rowValueBox}>
          {red && <Icon name="alert" size={14} color={colors.roseSoft} />}
          <Text style={[styles.rowValue, red && styles.red]}>{formatMoney(month.after)}</Text>
        </View>
      </View>

      <View style={styles.bars} importantForAccessibility="no-hide-descendants">
        {changed && (
          <View style={styles.barLine}>
            <View style={[styles.bar, styles.barBefore, barStyle(month.before, scale)]} />
          </View>
        )}
        <View style={[styles.barLine, styles.barLineMain]}>
          <View style={[styles.bar, barStyle(month.after, scale), { backgroundColor: red ? chartColors.statusCritical : chartColors.tasksCreated }]} />
        </View>
        {scale.hasNegative && <View style={[styles.zero, { left: `${scale.zero}%` as `${number}%` }]} />}
      </View>

      {(changed || red) && (
        <View style={styles.rowNotes}>
          {changed && <Text style={styles.rowNote}>{`Antes ${formatMoney(month.before)}`}</Text>}
          {red && <Text style={[styles.rowNote, styles.red]}>En rojo</Text>}
        </View>
      )}
    </View>
  )
}

type Props = { budget: BudgetState; projection: BudgetProjection; verdict: BudgetVerdict }

// El resultado en vivo: el veredicto, cuánto queda a fin de mes antes y después de los escenarios, y los meses que vienen.
const ResultCard = ({ budget, projection, verdict }: Props) => {
  const { summary, months } = projection
  const compare = summary.activeCount > 0
  const diff = Math.round((summary.endAfter - summary.endBefore) * 100) / 100
  const scale = scaleOf(months)
  const currentMonth = months[0].label.toLowerCase()

  return (
    <GlassCard padding={18}>
      <Text style={styles.title}>¿Me alcanza?</Text>

      <View style={styles.block}>
        <Verdict verdict={verdict} />
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{`Fin de ${currentMonth}, antes`}</Text>
          <Text style={[styles.statValue, summary.endBefore < 0 && styles.red]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(summary.endBefore)}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>{`Fin de ${currentMonth}, después`}</Text>
          <Text style={[styles.statValue, summary.endAfter < 0 && styles.red]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoney(summary.endAfter)}
          </Text>
          {compare && diff !== 0 && <Text style={styles.statDiff}>{`${diff > 0 ? "+" : "−"}${formatMoney(Math.abs(diff))}`}</Text>}
        </View>
      </View>

      <Text style={styles.subtitle}>Lo que te quedaría mes a mes</Text>
      <View style={styles.block}>
        <Segmented options={HORIZON_OPTIONS} value={String(budget.horizon)} onChange={(value) => budget.setHorizon(Number(value))} />
      </View>

      {compare && (
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendKey, { backgroundColor: chartColors.tasksCreated }]} />
            <Text style={styles.legendText}>Con tus escenarios</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendKey, styles.barBefore]} />
            <Text style={styles.legendText}>Antes</Text>
          </View>
        </View>
      )}

      <View style={styles.rows}>
        {months.map((month) => (
          <Row key={month.key} month={month} scale={scale} compare={compare} />
        ))}
      </View>

      <Text style={styles.footnote}>
        {`Es una estimación con lo que tienes y lo que escribas aquí; nada se guarda en tus datos reales.${
          budget.habit.enabled ? "" : " Sin tu ritmo habitual no cuenta tus gastos del día a día ni tus próximos ingresos: actívalo para una proyección más realista."
        }`}
      </Text>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  subtitle: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700", marginTop: 22 },
  block: { marginTop: 14 },
  verdict: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 16, borderWidth: 1, padding: 14 },
  verdictIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  verdictText: { flex: 1 },
  verdictTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "800" },
  verdictDetail: { color: "rgba(255,255,255,0.78)", fontSize: fontSize.sm, marginTop: 4, lineHeight: 19 },
  strip: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: "rgba(2,6,23,0.88)" },
  stripIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  stripText: { flex: 1 },
  stripTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "800" },
  stripDetail: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 1 },
  stats: { flexDirection: "row", gap: 10, marginTop: 14 },
  stat: { flex: 1, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.05)", paddingHorizontal: 12, paddingVertical: 10 },
  statLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  statValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", marginTop: 2 },
  statDiff: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 1 },
  legend: { flexDirection: "row", gap: 16, marginTop: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendKey: { width: 10, height: 10, borderRadius: 3 },
  legendText: { color: colors.textSecondary, fontSize: fontSize.xs },
  rows: { marginTop: 6 },
  row: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(255,255,255,0.1)" },
  rowHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  rowLabel: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm },
  rowValueBox: { flexDirection: "row", alignItems: "center", gap: 5 },
  rowValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  bars: { marginTop: 8, gap: 2 },
  barLine: { height: 6 },
  barLineMain: { height: 10 },
  bar: { position: "absolute", top: 0, bottom: 0, borderRadius: 3 },
  barBefore: { backgroundColor: "rgba(255,255,255,0.3)" },
  zero: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.4)" },
  rowNotes: { flexDirection: "row", gap: 12, marginTop: 4 },
  rowNote: { color: colors.textMuted, fontSize: fontSize.xs },
  red: { color: colors.roseSoft },
  footnote: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 14, lineHeight: 16 },
})

export default ResultCard
