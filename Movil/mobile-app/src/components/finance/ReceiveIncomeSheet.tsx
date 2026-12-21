import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { formatDate, formatMoney } from "../../Utils/Format"
import useLast from "../../state/useLast"
import useMoneyFieldState from "../../state/useMoneyFieldState"
import { colors, fontSize, radius } from "../../theme"
import type { Income } from "../../types/api"
import FormActions from "../FormActions"
import Sheet from "../Sheet"
import CurrencyFields from "./CurrencyFields"
import SavingsSlider from "./SavingsSlider"
import Text from "../AppText"

type Props = {
  // null lo mantiene cerrado
  income: Income | null
  // Recibe el % a ahorro y el tipo de cambio escrito a mano (null si se usa el de hoy o el ingreso es en la moneda principal);
  // debe devolver una promesa y lanzar si falla
  onConfirm: (percentage: number, exchangeRate: number | null) => Promise<void>
  // También es el «Más tarde»
  onClose: () => void
}

const ReceiveForm = ({ income, onConfirm, onClose }: { income: Income; onConfirm: Props["onConfirm"]; onClose: () => void }) => {
  // Un ingreso en otra moneda se convierte recién ahora, con el tipo de cambio de hoy (o el que escriba el usuario): al programarlo
  // solo era una estimación.
  const foreign = income.originalCurrency != null && income.originalAmount != null
  const [percentage, setPercentage] = useState(0)
  const [saving, setSaving] = useState(false)
  const money = useMoneyFieldState({
    initial: foreign ? { currency: income.originalCurrency ?? undefined } : undefined,
    amount: foreign ? (income.originalAmount ?? NaN) : income.totalAmount,
  })
  const total = foreign ? money.converted : income.totalAmount
  const totalKnown = Number.isFinite(total)

  const confirm = async () => {
    setSaving(true)
    try {
      await onConfirm(percentage, foreign ? money.payload().exchangeRate : null)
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
          {income.description}
        </Text>
        <Text style={styles.summaryAmount}>{foreign ? formatMoney(income.originalAmount ?? 0, income.originalCurrency ?? undefined) : formatMoney(income.totalAmount)}</Text>
        {foreign && totalKnown && <Text style={styles.summaryEquivalent}>{`≈ ${formatMoney(total)} al cambio de hoy`}</Text>}
        <Text style={styles.summaryDate}>{`Programado para el ${formatDate(income.incomeDate)}`}</Text>
      </View>

      {foreign && <CurrencyFields money={money} locked mode="rate" />}

      <SavingsSlider total={totalKnown ? total : 0} value={percentage} onChange={setPercentage} />

      <FormActions
        cancelLabel="Más tarde"
        submitLabel={saving ? "Confirmando..." : "Confirmar ingreso"}
        onCancel={onClose}
        onSubmit={confirm}
        disabled={foreign && !money.ready}
        busy={saving}
      />
    </>
  )
}

// Aparece cuando un ingreso programado llega a su fecha.
const ReceiveIncomeSheet = ({ income, onConfirm, onClose }: Props) => {
  const shown = useLast(income)

  return (
    <Sheet open={income != null} onClose={onClose} title="¡Llegó tu ingreso!" description="Elige cuánto destinar a ahorro; el resto irá a tu saldo de gastos">
      {shown && <ReceiveForm income={shown} onConfirm={onConfirm} onClose={onClose} />}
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
  summaryDate: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 4 },
})

export default ReceiveIncomeSheet
