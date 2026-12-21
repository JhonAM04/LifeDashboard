import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import useMainCurrency from "../../Hooks/UseCurrency"
import { decimalsOf } from "../../Utils/Currencies"
import { formatDate, formatMoney } from "../../Utils/Format"
import { chartColors, colors, fontSize } from "../../theme"
import type { BudgetItem, BudgetProjection, BudgetState } from "../../types/api"
import Text from "../AppText"
import GlassCard from "../GlassCard"
import Icon, { IconName } from "../Icon"
import MoneyField from "../MoneyField"
import MiniSwitch from "./MiniSwitch"

const sum = (items: BudgetItem[]) => Math.round(items.reduce((total, item) => total + item.amount, 0) * 100) / 100

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Una parte del punto de partida: ícono con su color, nombre y monto
const Part = ({ icon, color, label, value }: { icon: IconName; color: string; label: string; value: number }) => (
  <View style={styles.part}>
    <View style={[styles.partIcon, { backgroundColor: `${color}66` }]}>
      <Icon name={icon} size={18} color={colors.text} />
    </View>
    <View style={styles.partText}>
      <Text style={styles.partLabel}>{label}</Text>
      <Text style={styles.partValue} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  </View>
)

// Un interruptor con su explicación
const Option = ({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) => (
  <View style={styles.option}>
    <View style={styles.optionText}>
      <Text style={styles.optionLabel}>{label}</Text>
      {!!description && <Text style={styles.optionDescription}>{description}</Text>}
    </View>
    <MiniSwitch checked={checked} onChange={onChange} label={label} />
  </View>
)

// Qué dice el historial del ritmo habitual
const habitHint = (habit: BudgetState["habit"]) => {
  if (habit.failed) return "No pudimos leer tus últimos meses. Escribe tus números si quieres sumarlos."
  if (habit.months === 0) return "Aún no tienes un mes completo con movimientos. Escribe tus números si quieres sumarlos."
  return `Es el promedio de tus últimos ${habit.months === 1 ? "mes" : `${habit.months} meses`} (sin contar suscripciones, cuotas ni estados de cuenta importados). Puedes cambiarlo.`
}

type Props = { budget: BudgetState; projection: BudgetProjection }

// Con qué parte de la cuenta parte la calculadora: lo que tienes hoy, lo ya programado y, si el usuario quiere, su ritmo de siempre.
const StartCard = ({ budget, projection }: Props) => {
  const [showDetail, setShowDetail] = useState(false)
  const decimals = decimalsOf(useMainCurrency())
  const { includeSavings, includeScheduled, habit } = budget
  const { start, scheduled } = projection
  const month = projection.months[0].label.toLowerCase()
  const total = scheduled.incomes.length + scheduled.charges.length

  return (
    <GlassCard padding={18}>
      <Text style={styles.title}>Tu punto de partida</Text>
      <Text style={styles.subtitle}>Lo que tienes hoy y lo que ya está programado, tal como está en tu cuenta.</Text>

      <View style={styles.parts}>
        <Part icon="wallet" color={chartColors.income} label="Disponible" value={start.spendable} />
        <Part icon="lock" color={chartColors.savings} label="Ahorro" value={start.savings} />
      </View>

      <View style={styles.sections}>
        <Option
          checked={includeSavings}
          onChange={budget.setIncludeSavings}
          label="Contar mis ahorros"
          description={includeSavings ? "Se parte de tu disponible más tu ahorro." : "Solo se cuenta tu saldo disponible."}
        />

        <View style={styles.group}>
          <Option
            checked={includeScheduled}
            onChange={budget.setIncludeScheduled}
            label={`Contar lo ya programado hasta fin de ${month}`}
            description="Ingresos por recibir, suscripciones y cuotas (también los meses siguientes)."
          />
          {includeScheduled && (
            <View style={styles.box}>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>{plural(scheduled.incomes.length, "ingreso por recibir", "ingresos por recibir")}</Text>
                <Text style={styles.lineValue}>{`+ ${formatMoney(sum(scheduled.incomes))}`}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>{plural(scheduled.charges.length, "pago de suscripción o cuota", "pagos de suscripciones y cuotas")}</Text>
                <Text style={styles.lineValue}>{`− ${formatMoney(sum(scheduled.charges))}`}</Text>
              </View>

              {total > 0 && (
                <>
                  <Pressable
                    onPress={() => setShowDetail((v) => !v)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: showDetail }}
                    hitSlop={6}
                    style={styles.detailToggle}
                  >
                    <View style={showDetail && styles.flipped}>
                      <Icon name="chevronRight" size={14} color={colors.textMuted} />
                    </View>
                    <Text style={styles.detailToggleText}>Ver el detalle</Text>
                  </Pressable>
                  {showDetail && (
                    <View style={styles.detail}>
                      {scheduled.incomes.map((item, i) => (
                        <View key={`in-${i}`} style={styles.detailRow}>
                          <Text style={styles.detailText} numberOfLines={2}>{`${formatDate(item.date)} · ${item.title}${item.late ? " · por confirmar" : ""}`}</Text>
                          <Text style={styles.detailAmount}>{`+ ${formatMoney(item.amount)}`}</Text>
                        </View>
                      ))}
                      {scheduled.charges.map((item, i) => (
                        <View key={`out-${i}`} style={styles.detailRow}>
                          <Text style={styles.detailText} numberOfLines={2}>{`${formatDate(item.date)} · ${item.title}${item.late ? " · atrasado" : ""}`}</Text>
                          <Text style={styles.detailAmount}>{`− ${formatMoney(item.amount)}`}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}

              {scheduled.unknown > 0 && (
                <View style={styles.warning}>
                  <Icon name="alert" size={14} color={colors.amberSoft} />
                  <Text style={styles.warningText}>
                    {`${plural(scheduled.unknown, "suscripción en otra moneda no se cuenta", "suscripciones en otra moneda no se cuentan")} porque hoy no hay tipo de cambio para ${scheduled.unknown === 1 ? "ella" : "ellas"}.`}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.group}>
          <Option
            checked={habit.enabled}
            onChange={budget.setHabitEnabled}
            label="Sumar mi ritmo habitual"
            description="Tus ingresos y gastos de siempre. Los gastos del día a día se restan desde hoy; los ingresos, desde el mes que viene."
          />
          {habit.enabled && (
            <View style={styles.group}>
              <MoneyField label="Ingresos al mes" icon="trendUp" value={habit.income} onChangeText={budget.setHabitIncome} decimals={decimals} />
              <MoneyField label="Gastos al mes" hint="Sin suscripciones ni cuotas" icon="receipt" value={habit.spending} onChangeText={budget.setHabitSpending} decimals={decimals} />
              <Text style={styles.note}>{habitHint(habit)}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerLabel}>{`Te quedarían a fin de ${month}, sin escenarios`}</Text>
        <Text style={[styles.footerValue, projection.summary.endBefore < 0 && styles.red]} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(projection.summary.endBefore)}
        </Text>
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 3 },
  parts: { flexDirection: "row", gap: 10, marginTop: 14 },
  part: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  partIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  partText: { flex: 1 },
  partLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  partValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", marginTop: 1 },
  sections: { gap: 18, marginTop: 18, paddingTop: 18, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)" },
  group: { gap: 12 },
  option: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  optionText: { flex: 1 },
  optionLabel: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.sm, fontWeight: "600" },
  optionDescription: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 3, lineHeight: 16 },
  box: { gap: 6, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.05)", padding: 14 },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 12 },
  lineLabel: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm },
  lineValue: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.sm },
  detailToggle: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginTop: 4 },
  detailToggleText: { color: colors.textMuted, fontSize: fontSize.xs },
  flipped: { transform: [{ rotate: "90deg" }] },
  detail: { gap: 6, marginTop: 4, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(255,255,255,0.1)" },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  detailText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.xs },
  detailAmount: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.xs },
  warning: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 4 },
  warningText: { flex: 1, color: colors.amberSoft, fontSize: fontSize.xs, lineHeight: 16 },
  note: { color: colors.textFaint, fontSize: fontSize.xs, lineHeight: 16 },
  footer: { marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)", flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  footerLabel: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm },
  footerValue: { color: colors.text, fontSize: fontSize.xl, fontWeight: "800" },
  red: { color: colors.roseSoft },
})

export default StartCard
