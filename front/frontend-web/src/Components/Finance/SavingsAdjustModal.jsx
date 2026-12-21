import { useState } from "react"
import { formatMoney } from "../../Utils/Format"
import { toAmount } from "../../Utils/Finance"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"

const SavingsForm = ({ wallet, onSubmit, onClose }) => {
  const [amount, setAmount] = useState(String(wallet.savingsBalance))
  const [saving, setSaving] = useState(false)

  const value = toAmount(amount)
  const valid = Number.isFinite(value) && value >= 0
  const delta = valid ? Math.round((value - wallet.savingsBalance) * 100) / 100 : 0
  const canSubmit = !saving && valid && delta !== 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit(value)
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field
        id="savings-amount"
        name="amount"
        label="Nuevo saldo de ahorro"
        icon="lock"
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        autoFocus
        required
      />

      <dl className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 px-5 py-4 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-white/60">Saldo actual</dt>
          <dd className="tabular-nums text-white/85">{formatMoney(wallet.savingsBalance)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-white/60">Cambio</dt>
          <dd
            className={`flex items-center gap-1 font-semibold tabular-nums ${
              delta > 0 ? "text-emerald-300" : delta < 0 ? "text-rose-300" : "text-white/45"
            }`}
          >
            {delta !== 0 && <Icon name={delta > 0 ? "arrowUp" : "arrowDown"} className="h-3.5 w-3.5" />}
            {delta === 0 ? "Sin cambios" : `${delta > 0 ? "+" : "−"}${formatMoney(Math.abs(delta))}`}
          </dd>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 pt-2.5">
          <dt className="text-white/60">Total pasará a</dt>
          <dd className="font-semibold tabular-nums text-white">
            {valid ? formatMoney(wallet.spendableBalance + value) : "—"}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-white/50">Tu saldo disponible no cambia: solo se ajusta el ahorro.</p>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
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
          {saving ? "Guardando..." : "Guardar ahorro"}
        </button>
      </div>
    </form>
  )
}

// Ajuste manual del saldo de ahorro. wallet = null lo mantiene cerrado.
// onSubmit(nuevoSaldo) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const SavingsAdjustModal = ({ open, wallet, onSubmit, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Ajustar ahorro"
    description="Escribe cuánto tienes ahorrado: el total se actualiza con la diferencia"
    maxWidth="max-w-md"
  >
    {wallet && <SavingsForm wallet={wallet} onSubmit={onSubmit} onClose={onClose} />}
  </Modal>
)

export default SavingsAdjustModal
