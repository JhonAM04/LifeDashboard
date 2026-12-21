import { useEffect, useState } from "react"
import { toast } from "sonner"
import useApi from "../../Hooks/UseApi"
import { formatMoney } from "../../Utils/Format"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"
import ExpensesTable from "./ExpensesTable"

const currentPeriod = () => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

const monthLabel = ({ month, year }) => {
  const label = new Date(year, month - 1, 1).toLocaleDateString("es", { month: "long", year: "numeric" })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const Skeleton = () => (
  <div className="space-y-3" aria-busy="true">
    {[0, 1, 2].map((i) => (
      <div key={i} className="h-12 animate-pulse rounded-xl bg-white/10" />
    ))}
  </div>
)

const StatCard = ({ label, value, currency }) => (
  <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
    <p className="text-xs text-white/55">{label}</p>
    <p className="mt-1 text-xl font-bold text-white">{formatMoney(value, currency)}</p>
  </div>
)

// Qué se gastó con esta tarjeta mes a mes, cuánto se debe en total, y la opción de pagar (todo o un monto parcial, como el
// pago mínimo que indique el banco) desde el saldo disponible o el ahorro. card = null lo mantiene cerrado.
// El padre debe darle key={card?.id} para que cambiar de tarjeta la monte de nuevo (mes actual, formulario de pago limpio),
// en vez de tener que resetear ese estado a mano dentro de un efecto.
const CreditCardDetailModal = ({ card, wallet, version, onEdit, onDelete, onPay, onClose }) => {
  const { apiGetExpenses } = useApi()
  const [period, setPeriod] = useState(currentPeriod)
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [payAmount, setPayAmount] = useState("")
  const [paySource, setPaySource] = useState("spendable")
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    if (!card) return
    let cancelled = false
    apiGetExpenses(period)
      .then((data) => !cancelled && setExpenses(data.filter((e) => e.creditCardId === card.id)))
      .catch((error) => !cancelled && toast.error("No se pudieron cargar los gastos de la tarjeta", { description: error.message }))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // version cambia cada vez que se recargan las finanzas (ej. al editar o eliminar un gasto desde aquí mismo)
  }, [apiGetExpenses, card, period, version])

  if (!card) return null

  const isCurrentPeriod = period.month === currentPeriod().month && period.year === currentPeriod().year
  const shiftMonth = (delta) => {
    const date = new Date(period.year, period.month - 1 + delta, 1)
    setLoading(true)
    setPeriod({ month: date.getMonth() + 1, year: date.getFullYear() })
  }

  const monthTotal = expenses.reduce((sum, e) => sum + e.grossAmount, 0)
  const source = paySource === "savings" ? (wallet?.savingsBalance ?? 0) : (wallet?.spendableBalance ?? 0)
  const amount = Number(payAmount)
  const amountValid = Number.isFinite(amount) && amount > 0 && amount <= card.balance && amount <= source

  const handlePay = async (value) => {
    setPaying(true)
    try {
      await onPay(value, paySource === "savings")
      setPayAmount("")
    } catch {
      // onPay ya avisó el error
    } finally {
      setPaying(false)
    }
  }

  return (
    <Modal open={card != null} onClose={onClose} title={card.name} description={card.bankName ?? "Tarjeta de crédito"} maxWidth="max-w-4xl">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Debes" value={card.balance} currency={card.currency} />
          <StatCard label="Línea disponible" value={card.available} currency={card.currency} />
          <StatCard label="Línea de crédito" value={card.creditLine} currency={card.currency} />
        </div>

        {card.balance > 0 && (
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="mb-3 text-sm font-semibold text-white">Pagar tarjeta</p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-36">
                <Field
                  as="select"
                  id="pay-source"
                  name="source"
                  label="Desde"
                  icon="wallet"
                  value={paySource}
                  onChange={(e) => setPaySource(e.target.value)}
                >
                  <option value="spendable" className="bg-slate-900">
                    Disponible
                  </option>
                  <option value="savings" className="bg-slate-900">
                    Ahorro
                  </option>
                </Field>
              </div>
              <div className="w-32">
                <Field
                  id="pay-amount"
                  name="amount"
                  label="Monto"
                  icon="wallet"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                />
              </div>
              <button
                type="button"
                disabled={paying || !amountValid}
                onClick={() => handlePay(amount)}
                className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {paying ? "Pagando..." : "Pagar"}
              </button>
              <button
                type="button"
                disabled={paying || card.balance > source}
                onClick={() => handlePay(card.balance)}
                className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Pagar todo ({formatMoney(card.balance, card.currency)})
              </button>
            </div>
            <p className="mt-2 text-xs text-white/55">
              Tienes {formatMoney(source, card.currency)} {paySource === "savings" ? "ahorrados" : "disponibles"}. Escribe cualquier
              monto (por ejemplo, el pago mínimo que te indique el banco) o paga todo de una vez.
            </p>
          </div>
        )}

        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mes anterior"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <Icon name="chevronLeft" className="h-5 w-5" />
              </button>
              <p className="min-w-36 text-center text-sm font-semibold">{monthLabel(period)}</p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                disabled={isCurrentPeriod}
                aria-label="Mes siguiente"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <Icon name="chevronRight" className="h-5 w-5" />
              </button>
            </div>
            {!loading && expenses.length > 0 && (
              <p className="text-sm text-white/55">
                Gastado este mes <span className="font-semibold text-white">{formatMoney(monthTotal)}</span>
              </p>
            )}
          </div>

          {loading ? (
            <Skeleton />
          ) : expenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-white/55">No hay gastos con esta tarjeta en este mes.</p>
          ) : (
            <ExpensesTable expenses={expenses} onEdit={onEdit} onDelete={onDelete} />
          )}
        </div>
      </div>
    </Modal>
  )
}

export default CreditCardDetailModal
