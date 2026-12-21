import { useState } from "react"
import useMoneyField from "../../Hooks/UseMoneyField"
import { decimalsOf } from "../../Utils/Currencies"
import { todayString, tomorrowString } from "../../Utils/Dates"
import { toAmount } from "../../Utils/Finance"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"
import Segmented from "../Segmented"
import BankSelect from "./BankSelect"
import CurrencyFields from "./CurrencyFields"
import SavingsSlider from "./SavingsSlider"

const MODES = [
  { value: "received", label: "Ya lo recibí" },
  { value: "scheduled", label: "Programar" },
]

const IncomeForm = ({ banks, onSubmit, onCreateBank, onClose }) => {
  const [form, setForm] = useState({
    mode: "received",
    description: "",
    amount: "",
    bankId: "",
    incomeDate: todayString(),
    percentage: 0,
  })
  const [saving, setSaving] = useState(false)

  const received = form.mode === "received"
  const amount = toAmount(form.amount)
  const amountValid = Number.isFinite(amount) && amount > 0
  // Moneda del ingreso (y su tipo de cambio si no es la principal). El reparto con el ahorro se calcula sobre lo convertido.
  const money = useMoneyField({ amount })
  const step = decimalsOf(money.currency) === 0 ? "1" : "0.01"
  const canSubmit = !saving && form.description.trim() && amountValid && money.ready && form.incomeDate

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  // Un ingreso recibido es de hoy o antes; uno programado, de mañana en adelante.
  const handleMode = (mode) =>
    setForm((prev) => ({ ...prev, mode, incomeDate: mode === "received" ? todayString() : tomorrowString() }))

  const handleSubmit = async (e) => {
    e.preventDefault()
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
      // Quien llama ya avisó del error; el modal queda abierto para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Segmented options={MODES} value={form.mode} onChange={handleMode} label="Estado del ingreso" />

      <Field
        id="income-description"
        name="description"
        label="Descripción"
        icon="trendUp"
        type="text"
        placeholder="Ej. Sueldo, proyecto freelance"
        maxLength={120}
        value={form.description}
        onChange={handleChange}
        autoFocus
        required
      />

      <Field
        id="income-amount"
        name="amount"
        label="Monto total"
        hint={money.foreign ? `En ${money.currency}` : undefined}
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

      <CurrencyFields id="income" money={money} mode="rate" />

      <BankSelect
        id="income-bank"
        label="Banco donde lo recibes"
        banks={banks}
        value={form.bankId}
        onChange={(bankId) => setForm((prev) => ({ ...prev, bankId }))}
        onCreate={onCreateBank}
      />

      <Field
        id="income-date"
        name="incomeDate"
        label={received ? "Fecha de recepción" : "Fecha en que lo recibirás"}
        icon="calendar"
        type="date"
        max={received ? todayString() : undefined}
        min={received ? undefined : tomorrowString()}
        value={form.incomeDate}
        onChange={handleChange}
        className="scheme-dark"
        required
      />

      {received ? (
        <SavingsSlider
          total={Number.isFinite(money.converted) ? money.converted : 0}
          value={form.percentage}
          onChange={(percentage) => setForm((prev) => ({ ...prev, percentage }))}
        />
      ) : (
        <p className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/65">
          <Icon name="clock" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-white/50" />
          Ese día te preguntaremos cuánto quieres destinar a ahorro{money.foreign ? " y la convertiremos con el tipo de cambio de ese día" : ""}. Hasta entonces no afecta tus saldos.
        </p>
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
          {saving ? "Guardando..." : received ? "Registrar ingreso" : "Programar ingreso"}
        </button>
      </div>
    </form>
  )
}

// onSubmit(values) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const IncomeFormModal = ({ open, banks, onSubmit, onCreateBank, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Registrar ingreso"
    description="Anota un ingreso recibido o programa uno futuro"
  >
    <IncomeForm banks={banks} onSubmit={onSubmit} onCreateBank={onCreateBank} onClose={onClose} />
  </Modal>
)

export default IncomeFormModal
