import { useState } from "react"
import useMoneyField from "../../Hooks/UseMoneyField"
import { decimalsOf } from "../../Utils/Currencies"
import { formatDate, formatMoney } from "../../Utils/Format"
import { calcIgv, toAmount } from "../../Utils/Finance"
import { todayString } from "../../Utils/Dates"
import { planFromForm } from "../../Utils/Installments"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"
import Segmented from "../Segmented"
import Switch from "../Switch"
import BankSelect from "./BankSelect"
import CategoryFormModal from "./CategoryFormModal"
import CreditCardSelect from "./CreditCardSelect"
import CurrencyFields from "./CurrencyFields"
import InstallmentFields from "./InstallmentFields"

// Qué se está registrando: un gasto de una vez, una suscripción (se repite cada mes) o una compra a cuotas (termina).
const KINDS = [
  { value: "single", label: "Pago único" },
  { value: "subscription", label: "Suscripción" },
  { value: "installments", label: "En cuotas" },
]

const TITLES = { single: "Nuevo gasto", subscription: "Nueva suscripción", installments: "Nueva compra a cuotas" }
const DESCRIPTIONS = {
  single: "Se descontará de tu saldo disponible",
  subscription: "Un gasto que se repite cada mes",
  installments: "Un pago dividido en cuotas mensuales, con o sin intereses",
}

const ExpenseForm = ({ expense, categories, banks, creditCards, available, startKind, onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }) => {
  // Un gasto registrado en otra moneda se edita en esa moneda (con su monto original). Uno importado del banco es lo que trajo el
  // banco, ya en la moneda principal: se edita en esa.
  const foreignExpense = expense && !expense.isImported && expense.originalCurrency ? expense : null
  const [form, setForm] = useState(
    expense
      ? {
          description: expense.description,
          amount: String(foreignExpense ? foreignExpense.originalAmount : expense.grossAmount),
          categoryId: expense.categoryId,
          bankId: expense.bankId ?? "",
          creditCardId: expense.creditCardId ?? "",
          expenseDate: expense.expenseDate,
          calculateIgv: expense.calculateIgv,
          kind: "single",
          autoCharge: true,
          mode: "price",
          price: "",
          payment: "",
          count: "",
          paid: "",
          tea: "",
        }
      : {
          description: "",
          amount: "",
          categoryId: "",
          bankId: "",
          creditCardId: "",
          expenseDate: todayString(),
          calculateIgv: false,
          kind: startKind,
          autoCharge: true,
          mode: "price",
          price: "",
          payment: "",
          count: "",
          paid: "",
          tea: "",
        },
  )
  const [saving, setSaving] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)

  // Una suscripción o una compra a cuotas solo se crean; al editar un gasto el selector no aparece.
  const kind = expense ? "single" : form.kind
  const subscription = kind === "subscription"
  const installments = kind === "installments"
  // Se cobra en fechas futuras: no se exige saldo ahora (si el cobro es hoy y no alcanza, queda pendiente)
  const scheduled = subscription || installments
  const today = todayString()

  const plan = planFromForm(form)
  const amount = installments ? (plan.payment ?? NaN) : toAmount(form.amount)
  const amountValid = Number.isFinite(amount) && amount > 0
  // Moneda del monto (y su tipo de cambio si no es la principal). `converted` es lo que vale en la moneda principal.
  const money = useMoneyField({
    initial: foreignExpense ? { currency: foreignExpense.originalCurrency, rate: foreignExpense.exchangeRate } : undefined,
    amount,
  })
  const mainAmount = money.converted
  // El IGV es un impuesto peruano: solo se calcula en soles
  const igvAllowed = money.main === "PEN" && !money.foreign
  const step = decimalsOf(money.currency) === 0 ? "1" : "0.01"
  // Con tarjeta de crédito se compara contra su línea disponible, no contra la billetera (la compra es deuda, no toca el saldo).
  // Al editar, el monto original vuelve a donde estaba (la billetera, o la misma tarjeta), así que cuenta como disponible.
  const selectedCard = form.creditCardId ? creditCards.find((c) => c.id === form.creditCardId) : null
  const sameCardAsBefore = expense != null && expense.creditCardId === (selectedCard?.id ?? null)
  const limit = selectedCard
    ? selectedCard.available + (sameCardAsBefore ? expense.grossAmount : 0)
    : available + (expense && !expense.creditCardId ? expense.grossAmount : 0)
  // Un gasto importado de un estado de cuenta es historial: editarlo no toca el saldo, así que no se compara con él
  const exceeds = !scheduled && !expense?.isImported && amountValid && mainAmount > limit
  const chargeBlockedToday = scheduled && form.autoCharge && amountValid && mainAmount > limit && form.expenseDate <= today
  const canSubmit =
    !saving &&
    form.description.trim() &&
    (installments ? plan.ready : amountValid && !exceeds) &&
    money.ready &&
    form.categoryId &&
    form.expenseDate

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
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
        ...(installments ? { totalInstallments: plan.count, principal: plan.principal, paidInstallments: plan.paid } : {}),
      })
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {!expense && (
          <Segmented options={KINDS} value={form.kind} onChange={(value) => setForm((prev) => ({ ...prev, kind: value }))} label="Tipo de gasto" />
        )}

        <Field
          id="expense-description"
          name="description"
          label="Descripción"
          icon="receipt"
          type="text"
          placeholder={subscription ? "Ej. Netflix, gimnasio, alquiler" : installments ? "Ej. Laptop, celular, refrigeradora" : "¿En qué gastaste?"}
          maxLength={120}
          value={form.description}
          onChange={handleChange}
          autoFocus
          required
        />

        {installments ? (
          <>
            {/* La moneda va antes de los montos: el precio y la cuota se escriben en ella */}
            <CurrencyFields id="expense" money={money} mode="charge" perCharge="por cuota" />
            <InstallmentFields
              form={form}
              onChange={handleChange}
              onMode={(mode) => setForm((prev) => ({ ...prev, mode }))}
              plan={plan}
              nextDate={form.expenseDate}
              currency={money.currency}
            />
          </>
        ) : (
          <>
            <div>
              <Field
                id="expense-amount"
                name="amount"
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
                type="number"
                inputMode="decimal"
                step={step}
                min={step}
                placeholder={step === "1" ? "0" : "0.00"}
                value={form.amount}
                onChange={handleChange}
                required
              />
              {exceeds && (
                <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-200">
                  <Icon name="alert" className="h-3.5 w-3.5" />
                  {selectedCard ? "Supera tu línea de crédito disponible" : "Supera tu saldo disponible"}
                  {money.foreign ? ` (${formatMoney(mainAmount, money.main)})` : ""}
                </p>
              )}
            </div>
            {!expense?.isImported && <CurrencyFields id="expense" money={money} mode={subscription ? "charge" : "rate"} />}
          </>
        )}

        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field
              as="select"
              id="expense-category"
              name="categoryId"
              label="Categoría"
              icon="tag"
              value={form.categoryId}
              onChange={handleChange}
              required
            >
              <option value="" disabled className="bg-slate-900">
                Elige una categoría
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </Field>
          </div>
          <button
            type="button"
            onClick={() => setCategoryOpen(true)}
            aria-label="Nueva categoría"
            title="Nueva categoría"
            className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            <Icon name="plus" className="h-5 w-5" />
          </button>
        </div>

        <BankSelect
          id="expense-bank"
          label="Banco"
          banks={banks}
          value={form.bankId}
          // Un gasto se paga con un banco o con una tarjeta de crédito, no con los dos
          onChange={(bankId) => setForm((prev) => ({ ...prev, bankId, creditCardId: bankId ? "" : prev.creditCardId }))}
          onCreate={onCreateBank}
        />

        <CreditCardSelect
          id="expense-credit-card"
          label="Tarjeta de crédito"
          creditCards={creditCards}
          banks={banks}
          value={form.creditCardId}
          onChange={(creditCardId) => setForm((prev) => ({ ...prev, creditCardId, bankId: creditCardId ? "" : prev.bankId }))}
          onCreate={onCreateCreditCard}
          onCreateBank={onCreateBank}
        />

        <div>
          <Field
            id="expense-date"
            name="expenseDate"
            label={subscription ? "Todos los" : installments ? (plan.paid > 0 ? "Próxima cuota" : "Primera cuota") : "Fecha"}
            icon="calendar"
            type="date"
            min={scheduled ? today : undefined}
            value={form.expenseDate}
            onChange={handleChange}
            className="scheme-dark"
            required
          />
          {scheduled && form.expenseDate && (
            <p className="mt-1.5 text-xs text-white/55">
              {`Día ${Number(form.expenseDate.slice(8, 10))} de cada mes · ${installments ? (plan.paid > 0 ? "próxima cuota" : "primera cuota") : "primer cobro"} el ${formatDate(form.expenseDate)}`}
            </p>
          )}
        </div>

        {scheduled && (
          <div>
            <Switch
              checked={form.autoCharge}
              onChange={(value) => setForm((prev) => ({ ...prev, autoCharge: value }))}
              label="Descontar automáticamente de mi saldo"
              description={
                form.autoCharge
                  ? `El gasto se registra solo cada mes, en su fecha${installments ? " (hasta la última cuota)" : ""}`
                  : "Cada mes te pediremos confirmar el pago (antes o después de la fecha)"
              }
            />
            {chargeBlockedToday && (
              <p role="status" className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-200">
                <Icon name="alert" className="h-3.5 w-3.5" />
                Tu saldo de hoy no alcanza: el cobro quedará pendiente hasta que haya saldo
              </p>
            )}
          </div>
        )}

        {!installments && igvAllowed && (
          <Switch
            checked={form.calculateIgv}
            onChange={(value) => setForm((prev) => ({ ...prev, calculateIgv: value }))}
            label="Incluye IGV (18 %)"
            description={
              form.calculateIgv && amountValid
                ? `IGV incluido en el monto: ${formatMoney(calcIgv(amount))}`
                : "Se calcula sobre el monto ingresado"
            }
          />
        )}

        <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Guardando..."
              : expense
                ? "Guardar cambios"
                : subscription
                  ? "Crear suscripción"
                  : installments
                    ? "Crear compra a cuotas"
                    : "Registrar gasto"}
          </button>
        </div>
      </form>

      <CategoryFormModal
        open={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        onSubmit={async (name) => {
          const created = await onCreateCategory(name)
          setForm((prev) => ({ ...prev, categoryId: created.id }))
        }}
      />
    </>
  )
}

// Un mismo modal para crear (expense = null) y editar un gasto; al crear, el selector de arriba lo convierte en suscripción
// o en compra a cuotas. startKind ("single" | "subscription" | "installments") elige con cuál abre.
// onSubmit(values) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const ExpenseFormModal = ({ open, expense, categories, banks, creditCards, available, startKind = "single", onSubmit, onCreateCategory, onCreateBank, onCreateCreditCard, onClose }) => (
  <Modal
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
  </Modal>
)

export default ExpenseFormModal
