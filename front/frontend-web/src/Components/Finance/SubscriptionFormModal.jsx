import { useState } from "react"
import useMoneyField from "../../Hooks/UseMoneyField"
import { decimalsOf } from "../../Utils/Currencies"
import { calcIgv, toAmount } from "../../Utils/Finance"
import { todayString } from "../../Utils/Dates"
import { formatDate, formatMoney } from "../../Utils/Format"
import Field from "../Field"
import Modal from "../Modal"
import Switch from "../Switch"
import BankSelect from "./BankSelect"
import CreditCardSelect from "./CreditCardSelect"
import CurrencyFields from "./CurrencyFields"

const SubscriptionForm = ({ subscription, categories, banks, creditCards, onSubmit, onCreateBank, onCreateCreditCard, onClose }) => {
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
  const money = useMoneyField({ initial: { currency: subscription.currency }, amount })
  // El IGV es un impuesto peruano: solo se calcula en soles
  const igvAllowed = money.main === "PEN" && !money.foreign
  const step = decimalsOf(money.currency) === 0 ? "1" : "0.01"
  const canSubmit = !saving && form.description.trim() && amountValid && form.categoryId && form.nextDueDate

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
        calculateIgv: igvAllowed ? form.calculateIgv : false,
        categoryId: form.categoryId,
        bankId: form.bankId || null,
        creditCardId: form.creditCardId || null,
        nextDueDate: form.nextDueDate,
        autoCharge: form.autoCharge,
      })
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field
        id="subscription-description"
        name="description"
        label="Descripción"
        icon="receipt"
        type="text"
        maxLength={120}
        value={form.description}
        onChange={handleChange}
        autoFocus
        required
      />

      <Field
        id="subscription-amount"
        name="amount"
        label={isPlan ? "Valor de la cuota" : "Monto"}
        hint={`${isPlan ? "No se puede cambiar" : "Cada mes"}${money.foreign ? ` · en ${money.currency}` : ""}`}
        icon="wallet"
        type="number"
        inputMode="decimal"
        step={step}
        min={step}
        placeholder={step === "1" ? "0" : "0.00"}
        value={form.amount}
        onChange={handleChange}
        className={isPlan ? "opacity-60" : ""}
        disabled={isPlan}
        required
      />

      <CurrencyFields id="subscription" money={money} locked mode="charge" perCharge={isPlan ? "por cuota" : "por cobro"} />

      <Field
        as="select"
        id="subscription-category"
        name="categoryId"
        label="Categoría"
        icon="tag"
        value={form.categoryId}
        onChange={handleChange}
        required
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id} className="bg-slate-900">
            {c.name}
          </option>
        ))}
      </Field>

      <BankSelect
        id="subscription-bank"
        label="Banco"
        banks={banks}
        value={form.bankId}
        // Se paga con un banco o con una tarjeta de crédito, no con los dos
        onChange={(bankId) => setForm((prev) => ({ ...prev, bankId, creditCardId: bankId ? "" : prev.creditCardId }))}
        onCreate={onCreateBank}
      />

      <CreditCardSelect
        id="subscription-credit-card"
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
          id="subscription-next-date"
          name="nextDueDate"
          label={isPlan ? "Próxima cuota" : "Próximo cobro"}
          icon="calendar"
          type="date"
          // Si el cobro actual ya venció, esa fecha (pasada) se puede conservar; cualquier otra debe ser de hoy en adelante
          min={subscription.nextDueDate >= today ? today : undefined}
          value={form.nextDueDate}
          onChange={handleChange}
          className="scheme-dark"
          required
        />
        {form.nextDueDate && (
          <p className="mt-1.5 text-xs text-white/55">
            {`Todos los ${Number(form.nextDueDate.slice(8, 10))} de cada mes · próximo cobro el ${formatDate(form.nextDueDate)}`}
          </p>
        )}
      </div>

      <Switch
        checked={form.autoCharge}
        onChange={(value) => setForm((prev) => ({ ...prev, autoCharge: value }))}
        label="Descontar automáticamente de mi saldo"
        description={form.autoCharge ? "El gasto se registra solo cada mes, en su fecha" : "Cada mes te pediremos confirmar el pago"}
      />

      {!isPlan && igvAllowed && (
        <Switch
          checked={form.calculateIgv}
          onChange={(value) => setForm((prev) => ({ ...prev, calculateIgv: value }))}
          label="Incluye IGV (18 %)"
          description={
            form.calculateIgv && amountValid ? `IGV incluido en el monto: ${formatMoney(calcIgv(amount))}` : "Se calcula sobre el monto ingresado"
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
          {saving ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </form>
  )
}

// Edita una suscripción existente. subscription = null lo mantiene cerrado.
// onSubmit(values) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const SubscriptionFormModal = ({ subscription, categories, banks, creditCards, onSubmit, onCreateBank, onCreateCreditCard, onClose }) => (
  <Modal
    open={subscription != null}
    onClose={onClose}
    title={subscription?.totalInstallments != null ? "Editar compra a cuotas" : "Editar suscripción"}
    description={subscription?.totalInstallments != null ? "Los cambios valen desde la próxima cuota" : "Los cambios valen desde el próximo cobro"}
  >
    {subscription && (
      <SubscriptionForm
        subscription={subscription}
        categories={categories}
        banks={banks}
        creditCards={creditCards}
        onSubmit={onSubmit}
        onCreateBank={onCreateBank}
        onCreateCreditCard={onCreateCreditCard}
        onClose={onClose}
      />
    )}
  </Modal>
)

export default SubscriptionFormModal
