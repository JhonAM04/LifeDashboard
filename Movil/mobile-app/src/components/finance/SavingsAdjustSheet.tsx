import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { toAmount } from "../../Utils/Finance"
import { formatMoney } from "../../Utils/Format"
import useLast from "../../state/useLast"
import { colors, fontSize, radius } from "../../theme"
import type { Wallet } from "../../types/api"
import FormActions from "../FormActions"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Sheet from "../Sheet"
import Text from "../AppText"

type Props = {
  open: boolean
  // null lo mantiene cerrado
  wallet: Wallet | null
  // Recibe el nuevo saldo; debe devolver una promesa y lanzar si falla
  onSubmit: (savingsBalance: number) => Promise<void>
  onClose: () => void
}

const SavingsForm = ({ wallet, onSubmit, onClose }: { wallet: Wallet; onSubmit: Props["onSubmit"]; onClose: () => void }) => {
  const [amount, setAmount] = useState(String(wallet.savingsBalance))
  const [saving, setSaving] = useState(false)

  const value = toAmount(amount)
  const valid = Number.isFinite(value) && value >= 0
  const delta = valid ? Math.round((value - wallet.savingsBalance) * 100) / 100 : 0
  const canSubmit = valid && delta !== 0

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit(value)
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <MoneyField label="Nuevo saldo de ahorro" icon="lock" value={amount} onChangeText={setAmount} />

      <View style={styles.summary}>
        <View style={styles.line}>
          <Text style={styles.key}>Saldo actual</Text>
          <Text style={styles.val}>{formatMoney(wallet.savingsBalance)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.key}>Cambio</Text>
          <View style={styles.delta}>
            {delta !== 0 && <Icon name={delta > 0 ? "arrowUp" : "arrowDown"} size={14} color={delta > 0 ? "#6ee7b7" : "#fda4af"} />}
            <Text style={[styles.deltaText, { color: delta > 0 ? "#6ee7b7" : delta < 0 ? "#fda4af" : colors.textFaint }]}>
              {delta === 0 ? "Sin cambios" : `${delta > 0 ? "+" : "−"}${formatMoney(Math.abs(delta))}`}
            </Text>
          </View>
        </View>
        <View style={[styles.line, styles.total]}>
          <Text style={styles.key}>Total pasará a</Text>
          <Text style={styles.valStrong}>{valid ? formatMoney(wallet.spendableBalance + value) : "—"}</Text>
        </View>
      </View>

      <Text style={styles.note}>Tu saldo disponible no cambia: solo se ajusta el ahorro.</Text>

      <FormActions submitLabel={saving ? "Guardando..." : "Guardar ahorro"} onCancel={onClose} onSubmit={submit} disabled={!canSubmit} busy={saving} />
    </>
  )
}

// Ajuste manual del saldo de ahorro.
const SavingsAdjustSheet = ({ open, wallet, onSubmit, onClose }: Props) => {
  const shown = useLast(wallet)

  return (
    <Sheet open={open} onClose={onClose} title="Ajustar ahorro" description="Escribe cuánto tienes ahorrado: el total se actualiza con la diferencia">
      {shown && <SavingsForm wallet={shown} onSubmit={onSubmit} onClose={onClose} />}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  summary: {
    gap: 10,
    borderRadius: radius.card - 6,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  total: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.1)", paddingTop: 10 },
  key: { color: colors.textSecondary, fontSize: fontSize.sm },
  val: { color: "rgba(255,255,255,0.85)", fontSize: fontSize.sm },
  valStrong: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  delta: { flexDirection: "row", alignItems: "center", gap: 4 },
  deltaText: { fontSize: fontSize.sm, fontWeight: "700" },
  note: { color: colors.textMuted, fontSize: fontSize.xs },
})

export default SavingsAdjustSheet
