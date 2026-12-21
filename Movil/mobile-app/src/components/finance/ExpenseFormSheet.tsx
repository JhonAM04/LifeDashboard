import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { decimalsOf } from "../../Utils/Currencies"
import { todayString } from "../../Utils/Dates"
import { calcIgv, toAmount } from "../../Utils/Finance"
import { formatDate, formatMoney } from "../../Utils/Format"
import { planFromForm } from "../../Utils/Installments"
import useMoneyFieldState from "../../state/useMoneyFieldState"
import { colors, fontSize } from "../../theme"
import type { Bank, Category, CreditCard, Expense } from "../../types/api"
import DateField from "../DateField"
import Field from "../Field"
import FormActions from "../FormActions"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import Sheet from "../Sheet"
import Switch from "../Switch"
import BankPicker from "./BankPicker"
import CategoryPicker from "./CategoryPicker"
import CreditCardPicker from "./CreditCardPicker"
import { CreditCardValues } from "./CreditCardSheet"
import CurrencyFields from "./CurrencyFields"
import InstallmentFields, { InstallmentForm } from "./InstallmentFields"
import Text from "../AppText"

// Qué se está registrando: un gasto de una vez, una suscripción (se repite cada mes) o una compra a cuotas (termina).
export type ExpenseKind = "single" | "subscription" | "installments"

// En una suscripción o compra a cuotas expenseDate es la fecha del primer cobro (o de la próxima cuota si ya se pagaron algunas).
// En una compra a cuotas grossAmount es el valor de cada cuota.
export type ExpenseValues = {
  description: string
  grossAmount: number
  calculateIgv: boolean
  categoryId: string
  bankId: string | null
  creditCardId: string | null
  expenseDate: string
  kind: ExpenseKind
  autoCharge: boolean
  totalInstallments?: number
  principal?: number | null
  paidInstallments?: number
  // Moneda en la que se escribió grossAmount (null = la principal) y tipo de cambio escrito a mano (null = el de hoy)
  currency?: string | null
  exchangeRate?: number | null
}

type Props = {
  open: boolean
  expense: Expense | null
  categories: Category[]
  banks: Bank[]
  creditCards: CreditCard[]
  available: number
  // Con qué tipo abre la hoja al crear
  startKind?: ExpenseKind
  // Debe devolver una promesa y lanzar si falla (así la hoja no se cierra)
  onSubmit: (values: ExpenseValues) => Promise<void>
  onCreateCategory: (name: string) => Promise<Category>
  onCreateBank: (name: string) => Promise<Bank>
  onCreateCreditCard: (values: CreditCardValues) => Promise<CreditCard>
  onClose: () => void
}

const KINDS: { value: ExpenseKind; label: string }[] = [
  { value: "single", label: "Pago único" },
  { value: "subscription", label: "Suscripción" },
  { value: "installments", label: "En cuotas" },
]

const TITLES: Record<ExpenseKind, string> = { single: "Nuevo gasto", subscription: "Nueva suscripción", installments: "Nueva compra a cuotas" }
const DESCRIPTIONS: Record<ExpenseKind, string> = {
  single: "Se descontará de tu saldo disponible",
  subscription: "Un gasto que se repite cada mes",
  installments: "Un pago dividido en cuotas mensuales, con o sin intereses",
}

const EMPTY_INSTALLMENTS: InstallmentForm = { mode: "price", price: "", payment: "", count: "", paid: "", tea: "" }

const ExpenseForm = ({ expense, categories, banks, creditCards, available, startKind = "single", onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }: Omit<Props, "open">) => {
  // Un gasto registrado en otra moneda se edita en esa moneda (con su monto original). Uno importado del banco es lo que trajo el
  // banco, ya en la moneda principal: se edita en esa.
  const foreignExpense = expense && !expense.isImported && expense.originalCurrency && expense.originalAmount != null ? expense : null
  const [form, setForm] = useState({
    description: expense?.description ?? "",
    amount: expense ? String(foreignExpense ? foreignExpense.originalAmount : expense.grossAmount) : "",
    categoryId: expense?.categoryId ?? "",
    bankId: expense?.bankId ?? "",
    creditCardId: expense?.creditCardId ?? "",
    expenseDate: expense?.expenseDate ?? todayString(),
    calculateIgv: expense?.calculateIgv ?? false,
    kind: (expense ? "single" : startKind) as ExpenseKind,
    autoCharge: true,
    ...EMPTY_INSTALLMENTS,
  })
  const [saving, setSaving] = useState(false)

  // Una suscripción o una compra a cuotas solo se crean; al editar un gasto el selector no aparece.
  const kind = expense ? "single" : form.kind
  const subscription = kind === "subscription"
  const installments = kind === "installments"
  // Se cobra en fechas futuras: no se exige saldo ahora (si el cobro es hoy y no alcanza, queda pendiente)
  const scheduled = subscription || installments
  const today = todayString()

  const plan = planFromForm(form)
  const amount: number = installments ? (plan.payment ?? NaN) : toAmount(form.amount)
  const amountValid = Number.isFinite(amount) && amount > 0
  // Moneda del monto (y su tipo de cambio si no es la principal). `converted` es lo que vale en la moneda principal.
  const money = useMoneyFieldState({
    initial: foreignExpense ? { currency: foreignExpense.originalCurrency ?? undefined, rate: foreignExpense.exchangeRate } : undefined,
    amount,
  })
  const mainAmount = money.converted
  // El IGV es un impuesto peruano: solo se calcula en soles
  const igvAllowed = money.main === "PEN" && !money.foreign
  const decimals = decimalsOf(money.currency)
  // Con tarjeta de crédito se compara contra su línea disponible, no contra la billetera (la compra es deuda, no toca el saldo).
  // Al editar, el monto original vuelve a donde estaba (la billetera, o la misma tarjeta), así que cuenta como disponible.
  const selectedCard = form.creditCardId ? creditCards.find((c) => c.id === form.creditCardId) ?? null : null
  const sameCardAsBefore = expense != null && (expense.creditCardId ?? null) === (selectedCard?.id ?? null)
  const limit = selectedCard
    ? selectedCard.available + (sameCardAsBefore ? expense!.grossAmount : 0)
    : available + (expense && !expense.creditCardId ? expense.grossAmount : 0)
  // Un gasto importado de un estado de cuenta es historial: editarlo no toca el saldo, así que no se compara con él
  const exceeds = !scheduled && !expense?.isImported && amountValid && mainAmount > limit
  const chargeBlockedToday = scheduled && form.autoCharge && amountValid && mainAmount > limit && form.expenseDate <= today
  const canSubmit =
    !saving &&
    form.description.trim().length > 0 &&
    (installments ? plan.ready : amountValid && !exceeds) &&
    money.ready &&
    !!form.categoryId &&
    !!form.expenseDate

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }))

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit({
        description: form.description.trim(),
        grossAmount: amount,
        calculateIgv: installments || !igvAllowed ? false : form.calculateIgv,
        categoryId: form.categoryId,
        bankId: form.bankId || null,
        creditCardId: form.creditCardId || null,
        expenseDate: form.expenseDate,
        kind,
        autoCharge: form.autoCharge,
        ...money.payload(),
        ...(installments ? { totalInstallments: plan.count ?? undefined, principal: plan.principal, paidInstallments: plan.paid } : {}),
      })
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para corregir.
    } finally {
      setSaving(false)
    }
  }

  const dateLabel = subscription ? "Todos los" : installments ? (plan.paid > 0 ? "Próxima cuota" : "Primera cuota") : "Fecha"

  return (
    <>
      {!expense && <Segmented options={KINDS} value={form.kind} onChange={(value) => set("kind", value)} />}

      <Field
        label="Descripción"
        icon="receipt"
        placeholder={subscription ? "Ej. Netflix, gimnasio, alquiler" : installments ? "Ej. Laptop, celular, refrigeradora" : "¿En qué gastaste?"}
        maxLength={120}
        value={form.description}
        onChangeText={(v) => set("description", v)}
      />

      {installments ? (
        <>
          {/* La moneda va antes de los montos: el precio y la cuota se escriben en ella */}
          <CurrencyFields money={money} mode="charge" perCharge="por cuota" />
          <InstallmentFields
            form={form}
            onChange={(key, value) => setForm((prev) => ({ ...prev, [key]: value }))}
            plan={plan}
            nextDate={form.expenseDate}
            currency={money.currency}
          />
        </>
      ) : (
        <>
          <View style={styles.group}>
            <MoneyField
              label="Monto"
              hint={
                subscription
                  ? money.foreign
                    ? `Cada mes, en ${money.currency}`
                    : "Cada mes"
                  : money.foreign
                    ? `En ${money.currency} · ${selectedCard ? "línea disponible" : "disponible"}: ${formatMoney(limit)}`
                    : `${selectedCard ? "Línea disponible" : "Disponible"}: ${formatMoney(limit)}`
              }
              icon="wallet"
              value={form.amount}
              onChangeText={(v) => set("amount", v)}
              decimals={decimals}
            />
            {exceeds && (
              <View style={styles.alert} accessibilityRole="alert">
                <Icon name="alert" size={14} color={colors.roseSoft} />
                <Text style={styles.alertText}>
                  {`${selectedCard ? "Supera tu línea de crédito disponible" : "Supera tu saldo disponible"}${money.foreign ? ` (${formatMoney(mainAmount, money.main)})` : ""}`}
                </Text>
              </View>
            )}
          </View>
          {!expense?.isImported && <CurrencyFields money={money} mode={subscription ? "charge" : "rate"} />}
        </>
      )}

      <CategoryPicker categories={categories} value={form.categoryId} onChange={(id) => set("categoryId", id)} onCreate={onCreateCategory} />

      <BankPicker
        banks={banks}
        value={form.bankId}
        // Se paga con un banco o con una tarjeta de crédito, no con los dos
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
        <DateField label={dateLabel} value={form.expenseDate} onChange={(v) => set("expenseDate", v)} min={scheduled ? today : undefined} />
        {scheduled && !!form.expenseDate && (
          <Text style={styles.hint}>
            {`Día ${Number(form.expenseDate.slice(8, 10))} de cada mes · ${installments ? (plan.paid > 0 ? "próxima cuota" : "primera cuota") : "primer cobro"} el ${formatDate(form.expenseDate)}`}
          </Text>
        )}
      </View>

      {scheduled && (
        <View style={styles.group}>
          <Switch
            checked={form.autoCharge}
            onChange={(value) => set("autoCharge", value)}
            label="Descontar automáticamente de mi saldo"
            description={
              form.autoCharge
                ? `El gasto se registra solo cada mes, en su fecha${installments ? " (hasta la última cuota)" : ""}`
                : "Cada mes te pediremos confirmar el pago (antes o después de la fecha)"
            }
          />
          {chargeBlockedToday && (
            <View style={styles.alert} accessibilityRole="alert">
              <Icon name="alert" size={14} color={colors.amberSoft} />
              <Text style={styles.warnText}>Tu saldo de hoy no alcanza: el cobro quedará pendiente hasta que haya saldo</Text>
            </View>
          )}
        </View>
      )}

      {!installments && igvAllowed && (
        <Switch
          checked={form.calculateIgv}
          onChange={(value) => set("calculateIgv", value)}
          label="Incluye IGV (18 %)"
          description={form.calculateIgv && amountValid ? `IGV incluido en el monto: ${formatMoney(calcIgv(amount))}` : "Se calcula sobre el monto ingresado"}
        />
      )}

      <FormActions
        submitLabel={saving ? "Guardando..." : expense ? "Guardar cambios" : subscription ? "Crear suscripción" : installments ? "Crear compra a cuotas" : "Registrar gasto"}
        onCancel={onClose}
        onSubmit={submit}
        disabled={!canSubmit}
        busy={saving}
      />
    </>
  )
}

// Una misma hoja para crear (expense = null) y editar un gasto; al crear, el selector de arriba lo convierte en suscripción
// o en compra a cuotas.
const ExpenseFormSheet = ({ open, expense, categories, banks, creditCards, available, startKind = "single", onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }: Props) => (
  <Sheet
    open={open}
    onClose={onClose}
    title={expense ? "Editar gasto" : TITLES[startKind]}
    description={expense ? "Modifica los datos del gasto" : DESCRIPTIONS[startKind]}
  >
    <ExpenseForm
      expense={expense}
      categories={categories}
      banks={banks}
      creditCards={creditCards}
      available={available}
      startKind={startKind}
      onSubmit={onSubmit}
      onCreateCategory={onCreateCategory}
      onCreateBank={onCreateBank}
      onCreateCreditCard={onCreateCreditCard}
      onClose={onClose}
    />
  </Sheet>
)

const styles = StyleSheet.create({
  group: { gap: 6 },
  alert: { flexDirection: "row", alignItems: "center", gap: 6 },
  alertText: { color: colors.roseSoft, fontSize: fontSize.xs, flex: 1 },
  warnText: { color: colors.amberSoft, fontSize: fontSize.xs, flex: 1 },
  hint: { color: colors.textMuted, fontSize: fontSize.xs },
})

export default ExpenseFormSheet
