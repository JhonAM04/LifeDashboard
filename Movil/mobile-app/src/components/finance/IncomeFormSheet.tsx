import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { decimalsOf } from "../../Utils/Currencies"
import { todayString, tomorrowString } from "../../Utils/Dates"
import { toAmount } from "../../Utils/Finance"
import useMoneyFieldState from "../../state/useMoneyFieldState"
import { colors, fontSize, radius } from "../../theme"
import type { Bank } from "../../types/api"
import DateField from "../DateField"
import Field from "../Field"
import FormActions from "../FormActions"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import Sheet from "../Sheet"
import BankPicker from "./BankPicker"
import CurrencyFields from "./CurrencyFields"
import SavingsSlider from "./SavingsSlider"
import Text from "../AppText"

export type IncomeValues = {
  description: string
  totalAmount: number
  savingsPercentage: number
  incomeDate: string
  isReceived: boolean
  bankId: string | null
  // Moneda en la que se escribió totalAmount (null = la principal) y tipo de cambio escrito a mano (null = el de hoy)
  currency?: string | null
  exchangeRate?: number | null
}

type Props = {
  open: boolean
  banks: Bank[]
  onCreateBank: (name: string) => Promise<Bank>
  // Debe devolver una promesa y lanzar si falla (así la hoja no se cierra)
  onSubmit: (values: IncomeValues) => Promise<void>
  onClose: () => void
}

type Mode = "received" | "scheduled"

const MODES: { value: Mode; label: string }[] = [
  { value: "received", label: "Ya lo recibí" },
  { value: "scheduled", label: "Programar" },
]

const IncomeForm = ({ banks, onSubmit, onCreateBank, onClose }: Omit<Props, "open">) => {
  const [form, setForm] = useState({ mode: "received" as Mode, description: "", amount: "", bankId: "", incomeDate: todayString(), percentage: 0 })
  const [saving, setSaving] = useState(false)

  const received = form.mode === "received"
  const amount = toAmount(form.amount)
  const amountValid = Number.isFinite(amount) && amount > 0
  // Moneda del ingreso (y su tipo de cambio si no es la principal). El reparto con el ahorro se calcula sobre lo convertido.
  const money = useMoneyFieldState({ amount })
  const canSubmit = !saving && form.description.trim().length > 0 && amountValid && money.ready && !!form.incomeDate

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  // Un ingreso recibido es de hoy o antes; uno programado, de mañana en adelante.
  const changeMode = (mode: Mode) =>
    setForm((prev) => ({ ...prev, mode, incomeDate: mode === "received" ? todayString() : tomorrowString() }))

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit({
        description: form.description.trim(),
        totalAmount: amount,
        ...money.payload(),
        // Un ingreso programado se reparte recién cuando llega su fecha
        savingsPercentage: received ? form.percentage : 0,
        incomeDate: form.incomeDate,
        isReceived: received,
        bankId: form.bankId || null,
      })
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Segmented options={MODES} value={form.mode} onChange={changeMode} />

      <Field label="Descripción" icon="trendUp" placeholder="Ej. Sueldo, proyecto freelance" maxLength={120} value={form.description} onChangeText={(v) => set("description", v)} />

      <MoneyField
        label="Monto total"
        hint={money.foreign ? `En ${money.currency}` : undefined}
        icon="wallet"
        value={form.amount}
        onChangeText={(v) => set("amount", v)}
        decimals={decimalsOf(money.currency)}
      />

      <CurrencyFields money={money} mode="rate" />

      <BankPicker label="Banco donde lo recibes" banks={banks} value={form.bankId} onChange={(id) => set("bankId", id)} onCreate={onCreateBank} />

      <DateField
        label={received ? "Fecha de recepción" : "Fecha en que lo recibirás"}
        value={form.incomeDate}
        onChange={(v) => set("incomeDate", v)}
        max={received ? todayString() : undefined}
        min={received ? undefined : tomorrowString()}
      />

      {received ? (
        <SavingsSlider total={Number.isFinite(money.converted) ? money.converted : 0} value={form.percentage} onChange={(p) => set("percentage", p)} />
      ) : (
        <View style={styles.note}>
          <Icon name="clock" size={18} color={colors.textMuted} />
          <Text style={styles.noteText}>{`Ese día te preguntaremos cuánto quieres destinar a ahorro${money.foreign ? " y la convertiremos con el tipo de cambio de ese día" : ""}. Hasta entonces no afecta tus saldos.`}</Text>
        </View>
      )}

      <FormActions
        submitLabel={saving ? "Guardando..." : received ? "Registrar ingreso" : "Programar ingreso"}
        onCancel={onClose}
        onSubmit={submit}
        disabled={!canSubmit}
        busy={saving}
      />
    </>
  )
}

const IncomeFormSheet = ({ open, banks, onSubmit, onCreateBank, onClose }: Props) => (
  <Sheet open={open} onClose={onClose} title="Registrar ingreso" description="Anota un ingreso recibido o programa uno futuro">
    <IncomeForm banks={banks} onSubmit={onSubmit} onCreateBank={onCreateBank} onClose={onClose} />
  </Sheet>
)

const styles = StyleSheet.create({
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

export default IncomeFormSheet
