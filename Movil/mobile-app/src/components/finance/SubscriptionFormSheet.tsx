import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { decimalsOf } from "../../Utils/Currencies"
import { todayString } from "../../Utils/Dates"
import { calcIgv, toAmount } from "../../Utils/Finance"
import { formatDate, formatMoney } from "../../Utils/Format"
import useLast from "../../state/useLast"
import useMoneyFieldState from "../../state/useMoneyFieldState"
import { colors, fontSize } from "../../theme"
import type { Bank, Category, CreditCard, Subscription } from "../../types/api"
import DateField from "../DateField"
import Field from "../Field"
import FormActions from "../FormActions"
import MoneyField from "../MoneyField"
import Sheet from "../Sheet"
import Switch from "../Switch"
import BankPicker from "./BankPicker"
import CategoryPicker from "./CategoryPicker"
import CreditCardPicker from "./CreditCardPicker"
import { CreditCardValues } from "./CreditCardSheet"
import CurrencyFields from "./CurrencyFields"
import Text from "../AppText"

export type SubscriptionValues = {
  description: string
  grossAmount: number
  calculateIgv: boolean
  categoryId: string
  bankId: string | null
  creditCardId: string | null
  nextDueDate: string
  autoCharge: boolean
}

type Props = {
  // null lo mantiene cerrada
  subscription: Subscription | null
  categories: Category[]
  banks: Bank[]
  creditCards: CreditCard[]
  // Debe devolver una promesa y lanzar si falla (así la hoja no se cierra)
  onSubmit: (values: SubscriptionValues) => Promise<void>
  onCreateCategory: (name: string) => Promise<Category>
  onCreateBank: (name: string) => Promise<Bank>
  onCreateCreditCard: (values: CreditCardValues) => Promise<CreditCard>
  onClose: () => void
}

const SubscriptionForm = ({ subscription, categories, banks, creditCards, onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }: Omit<Props, "subscription"> & { subscription: Subscription }) => {
  const isPlan = subscription.totalInstallments != null
  const today = todayString()
  const [form, setForm] = useState({
    description: subscription.description,
    amount: String(subscription.grossAmount),
    categoryId: subscription.categoryId,
    bankId: subscription.bankId ?? "",
    creditCardId: subscription.creditCardId ?? "",
    nextDueDate: subscription.nextDueDate,
    calculateIgv: subscription.calculateIgv,
    autoCharge: subscription.autoCharge,
  })
  const [saving, setSaving] = useState(false)

  const amount = toAmount(form.amount)
  const amountValid = Number.isFinite(amount) && amount > 0
  // La moneda de la suscripción no se cambia (su monto está escrito en ella); se muestra con el cambio de hoy
  const money = useMoneyFieldState({ initial: { currency: subscription.currency }, amount })
  // El IGV es un impuesto peruano: solo se calcula en soles
  const igvAllowed = money.main === "PEN" && !money.foreign
  const canSubmit = !saving && form.description.trim().length > 0 && amountValid && !!form.categoryId && !!form.nextDueDate

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit({
        description: form.description.trim(),
        grossAmount: amount,
        calculateIgv: igvAllowed ? form.calculateIgv : false,
        categoryId: form.categoryId,
        bankId: form.bankId || null,
        creditCardId: form.creditCardId || null,
        nextDueDate: form.nextDueDate,
        autoCharge: form.autoCharge,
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
      <Field label="Descripción" icon="receipt" maxLength={120} value={form.description} onChangeText={(v) => set("description", v)} />

      <MoneyField
        label={isPlan ? "Valor de la cuota" : "Monto"}
        hint={`${isPlan ? "No se puede cambiar" : "Cada mes"}${money.foreign ? ` · en ${money.currency}` : ""}`}
        icon="wallet"
        value={form.amount}
        onChangeText={(v) => set("amount", v)}
        editable={!isPlan}
        disabledLook={isPlan}
        decimals={decimalsOf(money.currency)}
      />

      <CurrencyFields money={money} locked mode="charge" perCharge={isPlan ? "por cuota" : "por cobro"} />

      <CategoryPicker categories={categories} value={form.categoryId} onChange={(id) => set("categoryId", id)} onCreate={onCreateCategory} />

      <BankPicker
        banks={banks}
        value={form.bankId}
        onChange={(id) => setForm((prev) => ({ ...prev, bankId: id, creditCardId: id ? "" : prev.creditCardId }))}
        onCreate={onCreateBank}
      />

      <CreditCardPicker
        creditCards={creditCards}
        banks={banks}
        value={form.creditCardId}
        onChange={(id) => setForm((prev) => ({ ...prev, creditCardId: id, bankId: id ? "" : prev.bankId }))}
        onCreate={onCreateCreditCard}
        onCreateBank={onCreateBank}
      />

      <View style={styles.group}>
        {/* Si el cobro actual ya venció, esa fecha (pasada) se puede conservar; cualquier otra debe ser de hoy en adelante */}
        <DateField
          label={isPlan ? "Próxima cuota" : "Próximo cobro"}
          value={form.nextDueDate}
          onChange={(v) => set("nextDueDate", v)}
          min={subscription.nextDueDate >= today ? today : undefined}
        />
        {!!form.nextDueDate && (
          <Text style={styles.hint}>{`Todos los ${Number(form.nextDueDate.slice(8, 10))} de cada mes · próximo cobro el ${formatDate(form.nextDueDate)}`}</Text>
        )}
      </View>

      <Switch
        checked={form.autoCharge}
        onChange={(value) => set("autoCharge", value)}
        label="Descontar automáticamente de mi saldo"
        description={form.autoCharge ? "El gasto se registra solo cada mes, en su fecha" : "Cada mes te pediremos confirmar el pago"}
      />

      {!isPlan && igvAllowed && (
        <Switch
          checked={form.calculateIgv}
          onChange={(value) => set("calculateIgv", value)}
          label="Incluye IGV (18 %)"
          description={form.calculateIgv && amountValid ? `IGV incluido en el monto: ${formatMoney(calcIgv(amount))}` : "Se calcula sobre el monto ingresado"}
        />
      )}

      <FormActions submitLabel={saving ? "Guardando..." : "Guardar cambios"} onCancel={onClose} onSubmit={submit} disabled={!canSubmit} busy={saving} />
    </>
  )
}

// Edita una suscripción existente.
const SubscriptionFormSheet = ({ subscription, categories, banks, creditCards, onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }: Props) => {
  const shown = useLast(subscription)

  return (
    <Sheet
      open={subscription != null}
      onClose={onClose}
      title={shown?.totalInstallments != null ? "Editar compra a cuotas" : "Editar suscripción"}
      description={shown?.totalInstallments != null ? "Los cambios valen desde la próxima cuota" : "Los cambios valen desde el próximo cobro"}
    >
      {shown && (
        <SubscriptionForm
          subscription={shown}
          categories={categories}
          banks={banks}
          creditCards={creditCards}
          onSubmit={onSubmit}
          onCreateCategory={onCreateCategory}
          onCreateBank={onCreateBank}
          onCreateCreditCard={onCreateCreditCard}
          onClose={onClose}
        />
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  hint: { color: colors.textMuted, fontSize: fontSize.xs },
})

export default SubscriptionFormSheet
