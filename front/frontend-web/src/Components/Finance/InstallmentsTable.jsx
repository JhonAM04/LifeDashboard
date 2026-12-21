import { SUBSCRIPTION_STATUS } from "../../Utils/Finance"
import { formatDate, formatMoney } from "../../Utils/Format"
import { nextInstallmentText } from "../../Utils/Installments"
import Icon from "../Icon"

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"

const TONES = {
  neutral: "border-white/20 bg-white/5 text-white/70",
  warning: "border-amber-300/30 bg-amber-500/15 text-amber-200",
  danger: "border-rose-300/30 bg-rose-500/15 text-rose-200",
  success: "border-emerald-300/30 bg-emerald-500/15 text-emerald-200",
  muted: "border-white/10 bg-white/5 text-white/45",
}

const STATUS_ICON = { scheduled: "clock", due: "bell", insufficient: "alert", completed: "check" }

const StatusPill = ({ plan }) => {
  const status = SUBSCRIPTION_STATUS[plan.status]
  const extra = plan.pendingCount > 1 ? ` · ${plan.pendingCount}` : ""
  return (
    <span className={`${pill} ${TONES[status.tone]}`}>
      <Icon name={STATUS_ICON[plan.status]} className="h-3.5 w-3.5" />
      {status.label}
      {extra}
    </span>
  )
}

const iconButton =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition disabled:cursor-not-allowed disabled:opacity-35"

// Avance del plan: barra y "3 de 12 pagadas"
const Progress = ({ plan }) => {
  const percent = Math.round((plan.installmentsDone / plan.totalInstallments) * 100)
  return (
    <div className="w-40">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={plan.totalInstallments}
        aria-valuenow={plan.installmentsDone}
        aria-label={`${plan.installmentsDone} de ${plan.totalInstallments} cuotas pagadas`}
        className="h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-linear-to-r from-violet-400 via-fuchsia-400 to-cyan-300" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-white/55">
        {plan.installmentsDone} de {plan.totalInstallments} pagadas
      </p>
    </div>
  )
}

// plans: suscripciones con totalInstallments (ver apiGetSubscriptions)
const InstallmentsTable = ({ plans, busyId, onConfirm, onEdit, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-4xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="py-3 pr-4 font-medium">Compra</th>
          <th className="py-3 pr-4 font-medium">Avance</th>
          <th className="py-3 pr-4 font-medium">Próxima cuota</th>
          <th className="py-3 pr-4 text-right font-medium">Cuota</th>
          <th className="py-3 pr-4 text-right font-medium">Te falta pagar</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {plans.map((p) => {
          const busy = busyId === p.id
          const completed = p.status === "completed"
          // Confirmar: siempre en las manuales (también por adelantado); en las automáticas solo si quedó pendiente por falta de saldo
          const canConfirm = !completed && (!p.autoCharge || p.status === "insufficient")
          return (
            <tr key={p.id} className={`border-b border-white/5 transition-colors last:border-0 hover:bg-white/5 ${completed ? "opacity-60" : ""}`}>
              <td className="max-w-64 py-3.5 pr-4">
                <span className="block truncate font-medium text-white" title={p.description}>
                  {p.description}
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 text-xs text-white/75">
                  <Icon name="tag" className="h-3 w-3" />
                  {p.categoryName}
                </span>
                {p.bankName && (
                  <span className="ml-1.5 mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-200">
                    <Icon name="bank" className="h-3 w-3" />
                    {p.bankName}
                  </span>
                )}
                {p.creditCardName && (
                  <span className="ml-1.5 mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-200">
                    <Icon name="creditCard" className="h-3 w-3" />
                    {p.creditCardName}
                  </span>
                )}
              </td>
              <td className="py-3.5 pr-4">
                <Progress plan={p} />
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4">
                {completed ? (
                  <StatusPill plan={p} />
                ) : (
                  <>
                    <span className="mb-1 flex items-center gap-2 text-white/80">
                      <Icon name="calendar" className="h-4 w-4 text-white/45" />
                      {formatDate(p.nextDueDate)}
                    </span>
                    <span className="mb-1 block text-xs text-white/55">{nextInstallmentText(p)}</span>
                    <StatusPill plan={p} />
                    <span className="mt-1 block text-xs text-white/45">{p.autoCharge ? "Se descuenta sola" : "Tú confirmas el pago"}</span>
                  </>
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums font-semibold text-white">
                {formatMoney(p.grossAmount, p.currency)}
                {p.currentRate != null && (
                  <span className="mt-0.5 block text-xs font-normal text-amber-200/80">{p.mainAmount != null ? `≈ ${formatMoney(p.mainAmount)}` : "Sin tipo de cambio hoy"}</span>
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums">
                <span className="font-semibold text-white">{formatMoney(p.remainingDebt, p.currency)}</span>
                {p.remainingInterest != null && p.remainingInterest > 0 && (
                  <span className="mt-0.5 block text-xs text-fuchsia-200/80">{`incl. interés ${formatMoney(p.remainingInterest, p.currency)}`}</span>
                )}
                {p.totalInterest === 0 && <span className="mt-0.5 block text-xs text-white/45">Sin intereses</span>}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-1 text-right">
                <div className="inline-flex items-center gap-1">
                  {canConfirm && (
                    <button
                      type="button"
                      onClick={() => onConfirm(p)}
                      disabled={busy}
                      className="mr-1 cursor-pointer rounded-lg bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-wait disabled:opacity-70"
                    >
                      Pagar cuota
                    </button>
                  )}
                  {!completed && (
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      aria-label={`Editar: ${p.description}`}
                      title="Editar compra a cuotas"
                      className={`${iconButton} hover:bg-white/10 hover:text-white`}
                    >
                      <Icon name="edit" className="h-4.5 w-4.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(p)}
                    aria-label={`Eliminar: ${p.description}`}
                    title="Eliminar compra a cuotas"
                    className={`${iconButton} hover:bg-rose-500/20 hover:text-rose-200`}
                  >
                    <Icon name="trash" className="h-4.5 w-4.5" />
                  </button>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  </div>
)

export default InstallmentsTable
