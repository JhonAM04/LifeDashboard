import { useState } from "react"
import { StyleSheet, View } from "react-native"
import type { Bank, CreditCard } from "../../types/api"
import Field from "../Field"
import FormActions from "../FormActions"
import MoneyField from "../MoneyField"
import Sheet from "../Sheet"
import BankPicker from "./BankPicker"

export type CreditCardValues = { name: string; creditLine: number; closingDay: number; dueDay: number; bankId: string | null }

type Props = {
  open: boolean
  // null = crear una tarjeta nueva; si trae datos, los edita
  card: CreditCard | null
  banks: Bank[]
  onSubmit: (values: CreditCardValues) => Promise<unknown>
  onCreateBank: (name: string) => Promise<Bank>
  onClose: () => void
}

const digits = (text: string) => text.replace(/\D/g, "")

const CreditCardForm = ({ card, banks, onSubmit, onCreateBank, onClose }: Omit<Props, "open">) => {
  const [form, setForm] = useState({
    name: card?.name ?? "",
    creditLine: card ? String(card.creditLine) : "",
    closingDay: card ? String(card.closingDay) : "",
    dueDay: card ? String(card.dueDay) : "",
    bankId: card?.bankId ?? "",
  })
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const creditLine = Number(form.creditLine)
  const closingDay = Number(form.closingDay)
  const dueDay = Number(form.dueDay)
  const canSubmit =
    !saving &&
    form.name.trim().length > 0 &&
    Number.isFinite(creditLine) &&
    creditLine > 0 &&
    Number.isInteger(closingDay) &&
    closingDay >= 1 &&
    closingDay <= 31 &&
    Number.isInteger(dueDay) &&
    dueDay >= 1 &&
    dueDay <= 31

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit({ name: form.name.trim(), creditLine, closingDay, dueDay, bankId: form.bankId || null })
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Field label="Nombre" icon="creditCard" placeholder="Ej. BBVA Mastercard, Ripley Gold" maxLength={60} value={form.name} onChangeText={(v) => set("name", v)} />

      <MoneyField label="Línea de crédito" icon="wallet" value={form.creditLine} onChangeText={(v) => set("creditLine", v)} />

      <View style={styles.row}>
        <View style={styles.half}>
          <Field
            label="Día de cierre"
            hint="1-31"
            icon="calendar"
            keyboardType="number-pad"
            maxLength={2}
            placeholder="15"
            value={form.closingDay}
            onChangeText={(v) => set("closingDay", digits(v))}
          />
        </View>
        <View style={styles.half}>
          <Field
            label="Día de pago"
            hint="1-31"
            icon="bell"
            keyboardType="number-pad"
            maxLength={2}
            placeholder="25"
            value={form.dueDay}
            onChangeText={(v) => set("dueDay", digits(v))}
          />
        </View>
      </View>

      <BankPicker label="Banco emisor" banks={banks} value={form.bankId} onChange={(id) => set("bankId", id)} onCreate={onCreateBank} />

      <FormActions submitLabel={saving ? "Guardando..." : card ? "Guardar cambios" : "Crear tarjeta"} onCancel={onClose} onSubmit={submit} disabled={!canSubmit} busy={saving} />
    </>
  )
}

// Una misma hoja para crear (card = null) y editar una tarjeta de crédito.
const CreditCardSheet = ({ open, card, banks, onSubmit, onCreateBank, onClose }: Props) => (
  <Sheet open={open} onClose={onClose} title={card ? "Editar tarjeta" : "Nueva tarjeta de crédito"} description={card ? "Modifica los datos de tu tarjeta" : "Banco emisor, línea de crédito, cierre y fecha de pago"}>
    <CreditCardForm card={card} banks={banks} onSubmit={onSubmit} onCreateBank={onCreateBank} onClose={onClose} />
  </Sheet>
)

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  half: { flex: 1 },
})

export default CreditCardSheet
