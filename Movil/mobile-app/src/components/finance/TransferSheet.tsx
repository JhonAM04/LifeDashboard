import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { toAmount } from "../../Utils/Finance"
import { formatMoney } from "../../Utils/Format"
import useLast from "../../state/useLast"
import { colors, fontSize } from "../../theme"
import type { Wallet } from "../../types/api"
import FormActions from "../FormActions"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import Sheet from "../Sheet"
import Text from "../AppText"

export type TransferValues = { amount: number; moveToSpendable: boolean }

type Props = {
  open: boolean
  // null lo mantiene cerrado
  wallet: Wallet | null
  // Debe devolver una promesa y lanzar si falla (así la hoja no se cierra)
  onSubmit: (values: TransferValues) => Promise<void>
  onClose: () => void
}

type Direction = "toSpendable" | "toSavings"

const DIRECTIONS: { value: Direction; label: string }[] = [
  { value: "toSpendable", label: "Ahorro → Disponible" },
  { value: "toSavings", label: "Disponible → Ahorro" },
]

const BalanceChange = ({ label, before, after }: { label: string; before: number; after: number | null }) => (
  <View style={styles.change}>
    <Text style={styles.changeLabel}>{label}</Text>
    <View style={styles.changeValues}>
      <Text style={styles.before}>{formatMoney(before)}</Text>
      {after != null && (
        <>
          <Icon name="chevronRight" size={14} color={colors.textFaint} />
          <Text style={styles.after}>{formatMoney(after)}</Text>
        </>
      )}
    </View>
  </View>
)

const TransferForm = ({ wallet, onSubmit, onClose }: { wallet: Wallet; onSubmit: Props["onSubmit"]; onClose: () => void }) => {
  const [direction, setDirection] = useState<Direction>("toSpendable")
  const [amount, setAmount] = useState("")
  const [saving, setSaving] = useState(false)

  const toSpendable = direction === "toSpendable"
  const source = toSpendable ? wallet.savingsBalance : wallet.spendableBalance
  const value = toAmount(amount)
  const valid = Number.isFinite(value) && value > 0
  const exceeds = valid && value > source

  const sign = toSpendable ? 1 : -1
  const spendableAfter = valid && !exceeds ? wallet.spendableBalance + sign * value : null
  const savingsAfter = valid && !exceeds ? wallet.savingsBalance - sign * value : null

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit({ amount: value, moveToSpendable: toSpendable })
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Segmented options={DIRECTIONS} value={direction} onChange={setDirection} />

      <View style={styles.group}>
        <MoneyField label="Monto a traspasar" hint={`Máximo: ${formatMoney(source)}`} icon="swap" value={amount} onChangeText={setAmount} />
        <View style={styles.under}>
          {exceeds ? (
            <View style={styles.alert} accessibilityRole="alert">
              <Icon name="alert" size={14} color={colors.roseSoft} />
              <Text style={styles.alertText}>{`Supera el saldo de ${toSpendable ? "ahorro" : "disponible"}`}</Text>
            </View>
          ) : (
            <View />
          )}
          <Pressable onPress={() => setAmount(source.toFixed(2))} disabled={source <= 0} hitSlop={8} style={source <= 0 && styles.disabled}>
            <Text style={styles.useAll}>Usar todo</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.changes}>
        <BalanceChange label="Saldo disponible" before={wallet.spendableBalance} after={spendableAfter} />
        <BalanceChange label="Ahorro" before={wallet.savingsBalance} after={savingsAfter} />
      </View>

      <FormActions submitLabel={saving ? "Traspasando..." : "Traspasar"} onCancel={onClose} onSubmit={submit} disabled={!valid || exceeds} busy={saving} />
    </>
  )
}

// Mueve dinero entre ahorro y saldo disponible.
const TransferSheet = ({ open, wallet, onSubmit, onClose }: Props) => {
  const shown = useLast(wallet)

  return (
    <Sheet open={open} onClose={onClose} title="Traspasar saldo" description="Mueve dinero entre tu ahorro y tu saldo disponible">
      {shown && <TransferForm wallet={shown} onSubmit={onSubmit} onClose={onClose} />}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  under: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  alert: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  alertText: { color: colors.roseSoft, fontSize: fontSize.xs },
  useAll: { color: colors.violetSoft, fontSize: fontSize.sm, fontWeight: "700" },
  disabled: { opacity: 0.4 },
  changes: { flexDirection: "row", gap: 12 },
  change: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  changeLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  changeValues: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 4, rowGap: 2, marginTop: 4 },
  before: { color: colors.textMuted, fontSize: fontSize.sm },
  after: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
})

export default TransferSheet
