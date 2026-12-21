import { Pressable, StyleSheet, View } from "react-native"
import useMainCurrency from "../../Hooks/UseCurrency"
import { SCENARIO_TYPES } from "../../Utils/Budget"
import { decimalsOf } from "../../Utils/Currencies"
import { INSTALLMENTS_MAX, INSTALLMENTS_MIN } from "../../Utils/Installments"
import { colors, fontSize } from "../../theme"
import type { BudgetMonthChoice, BudgetScenario, BudgetScenarioResult } from "../../types/api"
import Text from "../AppText"
import ChipSelect from "../ChipSelect"
import Field from "../Field"
import Icon, { IconName } from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import MiniSwitch from "./MiniSwitch"

const REPEATS: { value: "once" | "monthly"; label: string }[] = [
  { value: "once", label: "Una vez" },
  { value: "monthly", label: "Cada mes" },
]

const AMOUNT_LABEL: Record<BudgetScenario["type"], string> = {
  oneOff: "Monto",
  monthlyExpense: "Monto al mes",
  income: "Monto",
  installments: "Precio total",
}

const digits = (text: string) => text.replace(/\D/g, "")

// Cuándo pasa, según el tipo (y, en un ingreso, si es de una vez o mensual)
const monthLabel = (scenario: BudgetScenario) => {
  if (scenario.type === "oneOff") return "¿Cuándo lo pagas?"
  if (scenario.type === "installments") return "Primera cuota"
  if (scenario.type === "income" && scenario.repeat === "once") return "¿Cuándo llega?"
  return "Desde cuándo"
}

type Props = {
  scenario: BudgetScenario
  // Lo que la proyección sabe de este escenario y sus líneas de resumen
  item: BudgetScenarioResult
  notes: string[]
  // Los meses entre los que elegir y hasta qué mes llega la proyección que se está viendo
  choices: BudgetMonthChoice[]
  horizon: number
  autoFocus: boolean
  onChange: (changes: Partial<BudgetScenario>) => void
  onRemove: () => void
}

// Un escenario ficticio: pocos datos, un interruptor para contarlo o no y, abajo, lo que pesa. Nada de esto se guarda.
const ScenarioCard = ({ scenario, item, notes, choices, horizon, autoFocus, onChange, onRemove }: Props) => {
  const meta = SCENARIO_TYPES[scenario.type] as { label: string; icon: IconName; help: string }
  const decimals = decimalsOf(useMainCurrency())
  const { plan } = item
  const beyond = plan.from > horizon

  return (
    <View style={[styles.card, !scenario.enabled && styles.cardOff]}>
      <View style={styles.header}>
        <View style={styles.iconBox}>
          <Icon name={meta.icon} size={18} color={colors.text} />
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {meta.label}
        </Text>
        <MiniSwitch
          checked={scenario.enabled}
          onChange={(enabled) => onChange({ enabled })}
          label={scenario.enabled ? `Dejar de contar: ${meta.label}` : `Contar: ${meta.label}`}
        />
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Quitar escenario: ${meta.label}`} style={styles.remove}>
          <Icon name="trash" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      <View style={styles.body}>
        {scenario.type === "income" && <Segmented options={REPEATS} value={scenario.repeat} onChange={(repeat) => onChange({ repeat })} />}

        <MoneyField
          label={scenario.type === "income" && scenario.repeat === "monthly" ? "Monto al mes" : AMOUNT_LABEL[scenario.type]}
          icon="wallet"
          value={scenario.amount}
          onChangeText={(amount) => onChange({ amount })}
          decimals={decimals}
          autoFocus={autoFocus}
        />

        <ChipSelect
          label={monthLabel(scenario)}
          options={choices.map((choice) => ({ value: choice.value, label: choice.short }))}
          value={scenario.month}
          onChange={(month) => onChange({ month })}
        />

        {scenario.type === "installments" && (
          <>
            <Field
              label="Número de cuotas"
              hint={`${INSTALLMENTS_MIN} a ${INSTALLMENTS_MAX}`}
              icon="repeat"
              keyboardType="number-pad"
              maxLength={3}
              placeholder="Ej. 12"
              value={scenario.count}
              onChangeText={(count) => onChange({ count: digits(count) })}
            />
            <MoneyField label="Interés (TEA)" hint="Opcional · 0 = sin intereses" icon="trendUp" placeholder="0" value={scenario.tea} onChangeText={(tea) => onChange({ tea })} />
          </>
        )}
      </View>

      {!!plan.error && (
        <View style={styles.error} accessibilityRole="alert">
          <Icon name="alert" size={14} color={colors.roseSoft} />
          <Text style={styles.errorText}>{plan.error}</Text>
        </View>
      )}

      {notes.length > 0 && (
        <View style={styles.notes} accessibilityLiveRegion="polite">
          {notes.map((note) => (
            <Text key={note} style={styles.note}>
              {note}
            </Text>
          ))}
        </View>
      )}

      {beyond && plan.ready && (
        <View style={styles.warning}>
          <Icon name="alert" size={14} color={colors.amberSoft} />
          <Text style={styles.warningText}>Empieza después del periodo que estás viendo, así que todavía no cuenta en el resultado.</Text>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, borderColor: colors.hairline, backgroundColor: "rgba(255,255,255,0.05)", padding: 14 },
  cardOff: { opacity: 0.6 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  title: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  remove: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  body: { gap: 14, marginTop: 14 },
  error: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 12 },
  errorText: { flex: 1, color: colors.roseSoft, fontSize: fontSize.xs, lineHeight: 16 },
  notes: { gap: 2, marginTop: 12 },
  note: { color: colors.textSecondary, fontSize: fontSize.xs, lineHeight: 17 },
  warning: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 10 },
  warningText: { flex: 1, color: colors.amberSoft, fontSize: fontSize.xs, lineHeight: 16 },
})

export default ScenarioCard
