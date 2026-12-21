import { useState } from "react"
import Field from "../Field"
import Modal from "../Modal"
import BankSelect from "./BankSelect"

const CreditCardForm = ({ card, banks, onSubmit, onCreateBank, onClose }) => {
  const [form, setForm] = useState(
    card
      ? { name: card.name, creditLine: String(card.creditLine), closingDay: String(card.closingDay), dueDay: String(card.dueDay), bankId: card.bankId ?? "" }
      : { name: "", creditLine: "", closingDay: "", dueDay: "", bankId: "" },
  )
  const [saving, setSaving] = useState(false)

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

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    // El modal se puede abrir desde dentro del formulario de un gasto: sin esto el envío subiría hasta ese formulario
    e.stopPropagation()
    setSaving(true)
    try {
      await onSubmit({ name: form.name.trim(), creditLine, closingDay, dueDay, bankId: form.bankId || null })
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
        id="credit-card-name"
        name="name"
        label="Nombre"
        icon="creditCard"
        type="text"
        placeholder="Ej. BBVA Mastercard, Ripley Gold"
        maxLength={60}
        value={form.name}
        onChange={handleChange}
        autoFocus
        required
      />

      <Field
        id="credit-card-line"
        name="creditLine"
        label="Línea de crédito"
        icon="wallet"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0.01"
        placeholder="0.00"
        value={form.creditLine}
        onChange={handleChange}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="credit-card-closing"
          name="closingDay"
          label="Día de cierre"
          hint="1-31"
          icon="calendar"
          type="number"
          inputMode="numeric"
          step="1"
          min="1"
          max="31"
          placeholder="15"
          value={form.closingDay}
          onChange={handleChange}
          required
        />
        <Field
          id="credit-card-due"
          name="dueDay"
          label="Día de pago"
          hint="1-31"
          icon="bell"
          type="number"
          inputMode="numeric"
          step="1"
          min="1"
          max="31"
          placeholder="25"
          value={form.dueDay}
          onChange={handleChange}
          required
        />
      </div>

      <BankSelect
        id="credit-card-bank"
        label="Banco emisor"
        banks={banks}
        value={form.bankId}
        onChange={(bankId) => setForm((prev) => ({ ...prev, bankId }))}
        onCreate={onCreateBank}
      />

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
          {saving ? "Guardando..." : card ? "Guardar cambios" : "Crear tarjeta"}
        </button>
      </div>
    </form>
  )
}

// Un mismo modal para crear (card = null) y editar una tarjeta de crédito.
// onSubmit(values) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const CreditCardFormModal = ({ open, card = null, banks, onSubmit, onCreateBank, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={card ? "Editar tarjeta" : "Nueva tarjeta de crédito"}
    description={card ? "Modifica los datos de tu tarjeta" : "Banco emisor, línea de crédito, cierre y fecha de pago"}
    maxWidth="max-w-md"
  >
    <CreditCardForm card={card} banks={banks} onSubmit={onSubmit} onCreateBank={onCreateBank} onClose={onClose} />
  </Modal>
)

export default CreditCardFormModal
