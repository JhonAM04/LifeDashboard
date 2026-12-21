import { useState } from "react"
import { todayString } from "../../Utils/Dates"
import { formatDate, formatMoney } from "../../Utils/Format"
import Field from "../Field"
import Icon from "../Icon"
import Modal from "../Modal"

// Cuándo se pagó respecto al vencimiento, en palabras
const timingText = (paidDate, dueDate) => {
  if (paidDate < dueDate) return "Pago adelantado: se registra antes del vencimiento"
  if (paidDate > dueDate) return "Pago posterior al vencimiento"
  return "Pago el día del vencimiento"
}

const ConfirmForm = ({ subscription, onConfirm, onClose }) => {
  const isPlan = subscription.totalInstallments != null
  // Una suscripción en otra moneda se cobra convertida con el tipo de cambio de hoy
  const foreign = subscription.currentRate != null && subscription.mainAmount != null
  const today = todayString()
  const [paidDate, setPaidDate] = useState(today)
  const [saving, setSaving] = useState(false)

  const handleConfirm = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onConfirm(paidDate)
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para reintentar.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleConfirm} className="space-y-5">
      <div className="rounded-2xl border border-white/15 bg-white/5 px-5 py-4">
        <p className="truncate text-sm text-white/60" title={subscription.description}>
          {subscription.description}
        </p>
        <p className="mt-1 text-3xl font-bold tracking-tight text-white">{formatMoney(subscription.grossAmount, subscription.currency)}</p>
        {foreign && <p className="mt-1 text-sm text-white/70">≈ {formatMoney(subscription.mainAmount)} al cambio de hoy</p>}
        <p className="mt-1 text-xs text-white/45">
          {isPlan
            ? `Cuota ${subscription.installmentsDone + 1} de ${subscription.totalInstallments} · vence el ${formatDate(subscription.nextDueDate)} · ${subscription.categoryName}`
            : `Cobro del ${formatDate(subscription.nextDueDate)} · ${subscription.categoryName}`}
          {subscription.pendingCount > 1 ? ` · ${subscription.pendingCount} ${isPlan ? "cuotas" : "cobros"} pendientes (se confirma la más antigua)` : ""}
        </p>
      </div>

      <div>
        <Field
          id="subscription-paid-date"
          label="¿Cuándo lo pagaste?"
          icon="calendar"
          type="date"
          max={today}
          value={paidDate}
          onChange={(e) => setPaidDate(e.target.value)}
          className="scheme-dark"
          required
        />
        {paidDate && <p className="mt-1.5 text-xs text-white/55">{timingText(paidDate, subscription.nextDueDate)}</p>}
      </div>

      <p className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/65">
        <Icon name="wallet" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-white/50" />
        Se descontará de tu saldo disponible y quedará registrado como gasto en la fecha que elijas.
      </p>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          Más tarde
        </button>
        <button
          type="submit"
          disabled={saving || !paidDate}
          className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-wait disabled:opacity-70"
        >
          {saving ? "Confirmando..." : "Confirmar pago"}
        </button>
      </div>
    </form>
  )
}

// Confirmar a mano el cobro de una suscripción, diciendo cuándo se pagó. subscription = null lo mantiene cerrado.
// onConfirm(fechaDePago) debe devolver una promesa y lanzar si falla; onClose también sirve para "más tarde".
const ConfirmSubscriptionModal = ({ subscription, onConfirm, onClose }) => (
  <Modal
    open={subscription != null}
    onClose={onClose}
    title="Confirmar pago"
    description={
      subscription?.totalInstallments != null
        ? "Registra la cuota con la fecha en que pagaste"
        : "Registra el cobro de tu suscripción con la fecha en que pagaste"
    }
    maxWidth="max-w-md"
  >
    {subscription && <ConfirmForm subscription={subscription} onConfirm={onConfirm} onClose={onClose} />}
  </Modal>
)

export default ConfirmSubscriptionModal
