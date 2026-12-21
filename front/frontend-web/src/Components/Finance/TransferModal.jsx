import { useState } from "react"
import { formatMoney } from "../../Utils/Format"
import { toAmount } from "../../Utils/Finance"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"
import Segmented from "../Segmented"

const DIRECTIONS = [
  { value: "toSpendable", label: "Ahorro → Disponible" },
  { value: "toSavings", label: "Disponible → Ahorro" },
]

const BalanceChange = ({ label, before, after }) => (
  <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
    <p className="text-xs text-white/60">{label}</p>
    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm tabular-nums">
      <span className="text-white/55">{formatMoney(before)}</span>
      {after != null && (
        <>
          <Icon name="chevronRight" className="h-3.5 w-3.5 text-white/40" />
          <span className="font-semibold text-white">{formatMoney(after)}</span>
        </>
      )}
    </p>
  </div>
)

const TransferForm = ({ wallet, onSubmit, onClose }) => {
  const [direction, setDirection] = useState("toSpendable")
  const [amount, setAmount] = useState("")
  const [saving, setSaving] = useState(false)

  const toSpendable = direction === "toSpendable"
  const source = toSpendable ? wallet.savingsBalance : wallet.spendableBalance
  const value = toAmount(amount)
  const valid = Number.isFinite(value) && value > 0
  const exceeds = valid && value > source
  const canSubmit = !saving && valid && !exceeds

  const sign = toSpendable ? 1 : -1
  const spendableAfter = valid && !exceeds ? wallet.spendableBalance + sign * value : null
  const savingsAfter = valid && !exceeds ? wallet.savingsBalance - sign * value : null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit({ amount: value, moveToSpendable: toSpendable })
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para corregir.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Segmented options={DIRECTIONS} value={direction} onChange={setDirection} label="Dirección del traspaso" />

      <div>
        <Field
          id="transfer-amount"
          name="amount"
          label="Monto a traspasar"
          hint={`Máximo: ${formatMoney(source)}`}
          icon="swap"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
          required
        />
        <div className="mt-1.5 flex items-center justify-between gap-3">
          {exceeds ? (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-rose-200">
              <Icon name="alert" className="h-3.5 w-3.5" />
              Supera el saldo de {toSpendable ? "ahorro" : "disponible"}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => setAmount(String(source))}
            disabled={source <= 0}
            className="cursor-pointer text-xs text-white/60 underline-offset-4 transition hover:text-white hover:underline disabled:cursor-not-allowed disabled:opacity-40"
          >
            Usar todo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <BalanceChange label="Saldo disponible" before={wallet.spendableBalance} after={spendableAfter} />
        <BalanceChange label="Ahorro" before={wallet.savingsBalance} after={savingsAfter} />
      </div>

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
          {saving ? "Traspasando..." : "Traspasar"}
        </button>
      </div>
    </form>
  )
}

// Mueve dinero entre ahorro y saldo disponible. wallet = null lo mantiene cerrado.
// onSubmit({ amount, moveToSpendable }) debe devolver una promesa y lanzar si falla.
const TransferModal = ({ open, wallet, onSubmit, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Traspasar saldo"
    description="Mueve dinero entre tu ahorro y tu saldo disponible"
    maxWidth="max-w-md"
  >
    {wallet && <TransferForm wallet={wallet} onSubmit={onSubmit} onClose={onClose} />}
  </Modal>
)

export default TransferModal
