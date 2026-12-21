import { useState } from "react"
import useMoneyField from "../../Hooks/UseMoneyField"
import { formatDate, formatMoney } from "../../Utils/Format"
import Modal from "../Modal"
import CurrencyFields from "./CurrencyFields"
import SavingsSlider from "./SavingsSlider"

const ReceiveForm = ({ income, onConfirm, onClose }) => {
  // Un ingreso en otra moneda se convierte recién ahora, con el tipo de cambio de hoy (o el que escriba el usuario): al programarlo
  // solo era una estimación.
  const foreign = income.originalCurrency != null && income.originalAmount != null
  const [percentage, setPercentage] = useState(0)
  const [saving, setSaving] = useState(false)
  const money = useMoneyField({
    initial: foreign ? { currency: income.originalCurrency } : undefined,
    amount: foreign ? income.originalAmount : income.totalAmount,
  })
  const total = foreign ? money.converted : income.totalAmount
  const totalKnown = Number.isFinite(total)

  const handleConfirm = async () => {
    setSaving(true)
    try {
      await onConfirm(percentage, foreign ? money.payload().exchangeRate : null)
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para reintentar.
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-4">
        <p className="truncate text-sm text-white/60" title={income.description}>
          {income.description}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-white">
          {foreign ? formatMoney(income.originalAmount, income.originalCurrency) : formatMoney(income.totalAmount)}
        </p>
        {foreign && totalKnown && <p className="mt-1 text-sm text-white/70">≈ {formatMoney(total)} al cambio de hoy</p>}
        <p className="mt-1 text-xs text-white/45">Programado para el {formatDate(income.incomeDate)}</p>
      </div>

      {foreign && <CurrencyFields id="receive" money={money} locked mode="rate" />}

      <SavingsSlider total={totalKnown ? total : 0} value={percentage} onChange={setPercentage} />

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          Más tarde
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={saving || (foreign && !money.ready)}
          className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Confirmando..." : "Confirmar ingreso"}
        </button>
      </div>
    </div>
  )
}

// Aparece cuando un ingreso programado llega a su fecha. income = null lo mantiene cerrado.
// onConfirm(porcentaje, tipoDeCambio) debe devolver una promesa y lanzar si falla (tipoDeCambio es null si se usa el de hoy o el
// ingreso es en la moneda principal); onClose lo deja para "más tarde".
const ReceiveIncomeModal = ({ income, onConfirm, onClose }) => (
  <Modal
    open={income != null}
    onClose={onClose}
    title="¡Llegó tu ingreso!"
    description="Elige cuánto destinar a ahorro; el resto irá a tu saldo de gastos"
    maxWidth="max-w-md"
  >
    {income && <ReceiveForm income={income} onConfirm={onConfirm} onClose={onClose} />}
  </Modal>
)

export default ReceiveIncomeModal
