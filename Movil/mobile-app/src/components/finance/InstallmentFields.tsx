import { StyleSheet, View } from "react-native"
import { decimalsOf } from "../../Utils/Currencies"
import { getMainCurrency } from "../../Utils/CurrencyStore"
import { formatDate, formatMoney } from "../../Utils/Format"
import { INSTALLMENTS_MAX, INSTALLMENTS_MIN, lastInstallmentDate, planFromForm } from "../../Utils/Installments"
import { colors, fontSize, radius } from "../../theme"
import Field from "../Field"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import Text from "../AppText"

export type InstallmentMode = "price" | "payment"

// Lo que el usuario escribe de una compra a cuotas (todo como texto, igual que en la web)
export type InstallmentForm = { mode: InstallmentMode; price: string; payment: string; count: string; paid: string; tea: string }

type Plan = ReturnType<typeof planFromForm>

type Props = {
  form: InstallmentForm
  onChange: <K extends keyof InstallmentForm>(key: K, value: InstallmentForm[K]) => void
  plan: Plan
  // Fecha de la próxima cuota ("YYYY-MM-DD" o "")
  nextDate: string
  // Moneda en la que se escriben el precio y la cuota (la principal si falta)
  currency?: string
}

const MODES: { value: InstallmentMode; label: string }[] = [
  { value: "price", label: "Tengo el precio" },
  { value: "payment", label: "Tengo la cuota" },
]

const digits = (text: string) => text.replace(/\D/g, "")

const Row = ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={[styles.rowValue, strong && styles.rowStrong]}>{value}</Text>
  </View>
)

// Lo que se pagará en total, el interés y cuándo termina, con lo que el usuario va escribiendo (en la moneda del plan)
const Summary = ({ plan, nextDate, currency }: { plan: Plan; nextDate: string; currency?: string }) => {
  if (plan.error) {
    return (
      <View style={styles.errorBox} accessibilityRole="alert">
        <Icon name="alert" size={16} color={colors.roseSoft} />
        <Text style={styles.errorText}>{plan.error}</Text>
      </View>
    )
  }

  if (!plan.ready || !plan.summary || plan.payment == null || plan.count == null) {
    return (
      <View style={styles.box}>
        <Text style={styles.waiting}>Completa los datos y te mostramos cuánto pagarás en total.</Text>
      </View>
    )
  }

  const { summary } = plan
  const remaining = plan.count - plan.paid
  const interestKnown = summary.totalInterest != null

  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <Text style={styles.boxLabel}>Pagarás</Text>
      <Text style={styles.big}>
        {formatMoney(plan.payment, currency)}
        <Text style={styles.bigSmall}>{`  × ${remaining} ${remaining === 1 ? "cuota" : "cuotas"}`}</Text>
      </Text>
      <View style={styles.rows}>
        <Row label="Total de las cuotas" value={formatMoney(summary.totalToPay, currency)} />
        {plan.paid > 0 && <Row label="Deuda que te queda" value={formatMoney(summary.remainingDebt, currency)} />}
        {interestKnown && (
          <Row
            label="Interés total"
            value={summary.totalInterest! > 0 ? `${formatMoney(summary.totalInterest!, currency)} · TEA ${Number(summary.annualRatePercent!.toFixed(1))} %` : "Sin intereses"}
            strong={summary.totalInterest! > 0}
          />
        )}
        {interestKnown && summary.totalInterest! > 0 && plan.paid > 0 && <Row label="Interés que te falta pagar" value={formatMoney(summary.remainingInterest!, currency)} />}
        {!!nextDate && <Row label="Última cuota" value={formatDate(lastInstallmentDate(nextDate, remaining))} />}
      </View>
      {!interestKnown && <Text style={styles.note}>Escribe el precio al contado y calculamos cuánto pagas de interés.</Text>}
    </View>
  )
}

// Campos de una compra a cuotas dentro del formulario de gastos.
const InstallmentFields = ({ form, onChange, plan, nextDate, currency }: Props) => (
  <View style={styles.block}>
    <View style={styles.group}>
      <Text style={styles.label}>¿Qué datos tienes?</Text>
      <Segmented options={MODES} value={form.mode} onChange={(mode) => onChange("mode", mode)} />
    </View>

    {form.mode === "price" ? (
      <>
        <MoneyField label="Precio total" hint="Lo que cuesta la compra" icon="wallet" value={form.price} onChangeText={(v) => onChange("price", v)} decimals={decimalsOf(currency ?? getMainCurrency())} />
        <Field
          label="Número de cuotas"
          hint={`${INSTALLMENTS_MIN} a ${INSTALLMENTS_MAX}`}
          icon="repeat"
          keyboardType="number-pad"
          maxLength={3}
          placeholder="Ej. 12"
          value={form.count}
          onChangeText={(v) => onChange("count", digits(v))}
        />
        <MoneyField label="Interés (TEA)" hint="Opcional · 0 = sin intereses" icon="trendUp" placeholder="0" value={form.tea} onChangeText={(v) => onChange("tea", v)} />
      </>
    ) : (
      <>
        <MoneyField label="Valor de cada cuota" icon="wallet" value={form.payment} onChangeText={(v) => onChange("payment", v)} decimals={decimalsOf(currency ?? getMainCurrency())} />
        <Field
          label="Número de cuotas"
          hint={`${INSTALLMENTS_MIN} a ${INSTALLMENTS_MAX}`}
          icon="repeat"
          keyboardType="number-pad"
          maxLength={3}
          placeholder="Ej. 12"
          value={form.count}
          onChangeText={(v) => onChange("count", digits(v))}
        />
        <MoneyField
          label="Precio al contado"
          hint="Opcional"
          icon="tag"
          placeholder="Para calcular el interés"
          value={form.price}
          onChangeText={(v) => onChange("price", v)}
          decimals={decimalsOf(currency ?? getMainCurrency())}
        />
      </>
    )}

    <Field
      label="Cuotas que ya pagaste"
      hint="Opcional"
      icon="check"
      keyboardType="number-pad"
      maxLength={3}
      placeholder="0"
      value={form.paid}
      onChangeText={(v) => onChange("paid", digits(v))}
    />

    <Summary plan={plan} nextDate={nextDate} currency={currency} />
  </View>
)

const styles = StyleSheet.create({
  block: { gap: 16 },
  group: { gap: 8 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  box: {
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  boxLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  big: { color: colors.text, fontSize: fontSize.xl, fontWeight: "800", letterSpacing: -0.3, marginTop: 2 },
  bigSmall: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: "500" },
  rows: { marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)", gap: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  rowLabel: { color: colors.textMuted, fontSize: fontSize.sm, flexShrink: 1 },
  rowValue: { color: colors.textSecondary, fontSize: fontSize.sm, textAlign: "right", flexShrink: 1 },
  rowStrong: { color: colors.text, fontWeight: "700" },
  note: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 8 },
  waiting: { color: colors.textMuted, fontSize: fontSize.sm },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(253,164,175,0.3)",
    backgroundColor: "rgba(244,63,94,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: { flex: 1, color: colors.roseSoft, fontSize: fontSize.sm, lineHeight: 19 },
})

export default InstallmentFields
