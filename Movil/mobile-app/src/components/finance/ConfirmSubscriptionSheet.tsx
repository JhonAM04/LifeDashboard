import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { todayString } from "../../Utils/Dates"
import { formatDate, formatMoney } from "../../Utils/Format"
import useLast from "../../state/useLast"
import { colors, fontSize, radius } from "../../theme"
import type { Subscription } from "../../types/api"
import DateField from "../DateField"
import FormActions from "../FormActions"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Text from "../AppText"

type Props = {
  // null lo mantiene cerrado
  subscription: Subscription | null
  // Recibe la fecha en que se pagó; debe devolver una promesa y lanzar si falla
  onConfirm: (paidDate: string) => Promise<void>
  // También es el «Más tarde»
  onClose: () => void
}

// Cuándo se pagó respecto al vencimiento, en palabras
const timingText = (paidDate: string, dueDate: string) => {
  if (paidDate < dueDate) return "Pago adelantado: se registra antes del vencimiento"
  if (paidDate > dueDate) return "Pago posterior al vencimiento"
  return "Pago el día del vencimiento"
}

const ConfirmForm = ({ subscription, onConfirm, onClose }: { subscription: Subscription; onConfirm: Props["onConfirm"]; onClose: () => void }) => {
  const isPlan = subscription.totalInstallments != null
  // Una suscripción en otra moneda se cobra convertida con el tipo de cambio de hoy
  const foreign = subscription.currentRate != null && subscription.mainAmount != null
  const today = todayString()
  const [paidDate, setPaidDate] = useState(today)
  const [saving, setSaving] = useState(false)

  const confirm = async () => {
    setSaving(true)
    try {
      await onConfirm(paidDate)
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para reintentar.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <View style={styles.summary}>
        <Text style={styles.summaryTitle} numberOfLines={2}>
          {subscription.description}
        </Text>
        <Text style={styles.summaryAmount}>{formatMoney(subscription.grossAmount, subscription.currency)}</Text>
        {foreign && <Text style={styles.summaryEquivalent}>{`≈ ${formatMoney(subscription.mainAmount ?? 0)} al cambio de hoy`}</Text>}
        <Text style={styles.summaryDate}>
          {isPlan
            ? `Cuota ${subscription.installmentsDone + 1} de ${subscription.totalInstallments} · vence el ${formatDate(subscription.nextDueDate)} · ${subscription.categoryName}`
            : `Cobro del ${formatDate(subscription.nextDueDate)} · ${subscription.categoryName}`}
          {subscription.pendingCount > 1 ? ` · ${subscription.pendingCount} ${isPlan ? "cuotas" : "cobros"} pendientes (se confirma la más antigua)` : ""}
        </Text>
      </View>

      <View style={styles.group}>
        <DateField label="¿Cuándo lo pagaste?" value={paidDate} onChange={setPaidDate} max={today} />
        {!!paidDate && <Text style={styles.timing}>{timingText(paidDate, subscription.nextDueDate)}</Text>}
      </View>

      <View style={styles.note}>
        <Icon name="wallet" size={18} color={colors.textMuted} />
        <Text style={styles.noteText}>Se descontará de tu saldo disponible y quedará registrado como gasto en la fecha que elijas.</Text>
      </View>

      <FormActions cancelLabel="Más tarde" submitLabel={saving ? "Confirmando..." : "Confirmar pago"} onCancel={onClose} onSubmit={confirm} disabled={!paidDate} busy={saving} />
    </>
  )
}

// Confirmar a mano el cobro de una suscripción, diciendo cuándo se pagó.
const ConfirmSubscriptionSheet = ({ subscription, onConfirm, onClose }: Props) => {
  const shown = useLast(subscription)

  return (
    <Sheet
      open={subscription != null}
      onClose={onClose}
      title="Confirmar pago"
      description={shown?.totalInstallments != null ? "Registra la cuota con la fecha en que pagaste" : "Registra el cobro de tu suscripción con la fecha en que pagaste"}
    >
      {shown && <ConfirmForm subscription={shown} onConfirm={onConfirm} onClose={onClose} />}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  summary: {
    borderRadius: radius.card - 6,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  summaryTitle: { color: colors.textSecondary, fontSize: fontSize.sm },
  summaryAmount: { color: colors.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5, marginTop: 4 },
  summaryEquivalent: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 4 },
  summaryDate: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 4, lineHeight: 17 },
  group: { gap: 6 },
  timing: { color: colors.textMuted, fontSize: fontSize.xs },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noteText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 19 },
})

export default ConfirmSubscriptionSheet
