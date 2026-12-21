import { SUBSCRIPTION_STATUS, chargeDayText } from "../../Utils/Finance"
import { formatDate, formatMoney } from "../../Utils/Format"
import Icon from "../Icon"

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"

const TONES = {
  neutral: "border-white/20 bg-white/5 text-white/70",
  warning: "border-amber-300/30 bg-amber-500/15 text-amber-200",
  danger: "border-rose-300/30 bg-rose-500/15 text-rose-200",
  muted: "border-white/10 bg-white/5 text-white/45",
}

const STATUS_ICON = { scheduled: "clock", due: "bell", insufficient: "alert", paused: "pause" }

const StatusPill = ({ subscription }) => {
  const status = SUBSCRIPTION_STATUS[subscription.status]
  const extra = subscription.pendingCount > 1 ? ` · ${subscription.pendingCount}` : ""
  return (
    <span className={`${pill} ${TONES[status.tone]}`}>
      <Icon name={STATUS_ICON[subscription.status]} className="h-3.5 w-3.5" />
      {status.label}
      {extra}
    </span>
  )
}

const iconButton =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition disabled:cursor-not-allowed disabled:opacity-35"

// subscriptions: [{ id, description, categoryName, grossAmount, igvAmount, calculateIgv, dayOfMonth, autoCharge, isActive,
//                   nextDueDate, pendingCount, status }]
const SubscriptionsTable = ({ subscriptions, busyId, onConfirm, onSkip, onToggleActive, onEdit, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-4xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="py-3 pr-4 font-medium">Suscripción</th>
          <th className="py-3 pr-4 font-medium">Cobro</th>
          <th className="py-3 pr-4 font-medium">Próximo cobro</th>
          <th className="py-3 pr-4 text-right font-medium">Monto</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {subscriptions.map((s) => {
          const busy = busyId === s.id
          // Confirmar: siempre en las manuales (también por adelantado); en las automáticas solo si quedó pendiente por falta de saldo
          const canConfirm = s.isActive && (!s.autoCharge || s.status === "insufficient")
          return (
            <tr key={s.id} className={`border-b border-white/5 transition-colors last:border-0 hover:bg-white/5 ${s.isActive ? "" : "opacity-60"}`}>
              <td className="max-w-64 py-3.5 pr-4">
                <span className="block truncate font-medium text-white" title={s.description}>
                  {s.description}
                </span>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 text-xs text-white/75">
                  <Icon name="tag" className="h-3 w-3" />
                  {s.categoryName}
                </span>
                {s.bankName && (
                  <span className="ml-1.5 mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-200">
                    <Icon name="bank" className="h-3 w-3" />
                    {s.bankName}
                  </span>
                )}
                {s.creditCardName && (
                  <span className="ml-1.5 mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-200">
                    <Icon name="creditCard" className="h-3 w-3" />
                    {s.creditCardName}
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-white/75">
                <span className="flex items-center gap-2">
                  <Icon name="repeat" className="h-4 w-4 text-white/45" />
                  {chargeDayText(s.dayOfMonth)}
                </span>
                <span className="mt-0.5 block text-xs text-white/45">{s.autoCharge ? "Se descuenta sola" : "Tú confirmas el pago"}</span>
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4">
                <span className="mb-1 flex items-center gap-2 text-white/80">
                  <Icon name="calendar" className="h-4 w-4 text-white/45" />
                  {formatDate(s.nextDueDate)}
                </span>
                <StatusPill subscription={s} />
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums">
                <span className="font-semibold text-white">{formatMoney(s.grossAmount, s.currency)}</span>
                {s.currentRate != null && (
                  <span className="mt-0.5 block text-xs text-amber-200/80">{s.mainAmount != null ? `≈ ${formatMoney(s.mainAmount)}` : "Sin tipo de cambio hoy"}</span>
                )}
                {s.calculateIgv && <span className="mt-0.5 block text-xs text-white/45">{`IGV ${formatMoney(s.igvAmount, s.currency)}`}</span>}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-1 text-right">
                <div className="inline-flex items-center gap-1">
                  {canConfirm && (
                    <button
                      type="button"
                      onClick={() => onConfirm(s)}
                      disabled={busy}
                      className="mr-1 cursor-pointer rounded-lg bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-wait disabled:opacity-70"
                    >
                      Confirmar pago
                    </button>
                  )}
                  {s.isActive && (
                    <button
                      type="button"
                      onClick={() => onSkip(s)}
                      disabled={busy}
                      aria-label={`Omitir el cobro de: ${s.description}`}
                      title="Omitir este cobro (no registra gasto)"
                      className={`${iconButton} hover:bg-white/10 hover:text-white`}
                    >
                      <Icon name="skip" className="h-4.5 w-4.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleActive(s)}
                    disabled={busy}
                    aria-label={`${s.isActive ? "Pausar" : "Reanudar"}: ${s.description}`}
                    title={s.isActive ? "Pausar" : "Reanudar"}
                    className={`${iconButton} hover:bg-white/10 hover:text-white`}
                  >
                    <Icon name={s.isActive ? "pause" : "play"} className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(s)}
                    aria-label={`Editar: ${s.description}`}
                    title="Editar suscripción"
                    className={`${iconButton} hover:bg-white/10 hover:text-white`}
                  >
                    <Icon name="edit" className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(s)}
                    aria-label={`Eliminar: ${s.description}`}
                    title="Eliminar suscripción"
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

export default SubscriptionsTable
