import { KINDS, KIND_TITLES, dayTotals, describeEvents, longDate } from "../../Utils/Calendar"
import { formatMoney } from "../../Utils/Format"
import GlassCard from "../Dashboard/GlassCard"
import Icon from "../Icon"

const TONES = {
  success: "border-emerald-300/30 bg-emerald-500/15 text-emerald-200",
  warning: "border-amber-300/30 bg-amber-500/15 text-amber-200",
  danger: "border-rose-300/30 bg-rose-500/15 text-rose-200",
  neutral: "border-white/20 bg-white/5 text-white/70",
}

const pill = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium"

// Los ingresos suman; el resto (gastos y cobros de suscripciones) resta.
const signed = (event) => (event.type === "income" ? `+${formatMoney(event.amount)}` : formatMoney(-event.amount))

const EventRow = ({ event }) => (
  <li className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
    {/* El color identifica el tipo; el texto de al lado lo repite para que no dependa solo del color */}
    <span className="w-1.5 shrink-0 self-stretch rounded-full" style={{ backgroundColor: KINDS[event.kind].color }} />
    <div className="min-w-0 flex-1">
      <p className="text-xs text-white/55">{KIND_TITLES[event.kind]}</p>
      <p className={`mt-0.5 font-medium ${event.done ? "text-white/45 line-through" : "text-white"}`}>{event.title}</p>
      {event.detail && <p className="mt-0.5 text-xs text-white/55">{event.detail}</p>}
      {event.note && <p className="mt-1 line-clamp-2 text-xs text-white/45">{event.note}</p>}
    </div>
    <div className="flex shrink-0 flex-col items-end gap-1.5">
      {event.amount != null && <p className="font-semibold tabular-nums">{signed(event)}</p>}
      {event.status && <span className={`${pill} ${TONES[event.status.tone]}`}>{event.status.label}</span>}
    </div>
  </li>
)

// Lo que pasa el día seleccionado, debajo del calendario. events: ya ordenados por tipo.
const DayDetail = ({ date, events, today }) => {
  const { spent, received } = dayTotals(events)

  return (
    <GlassCard className="p-5 sm:p-6" delay={120}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-white/55">{date === today ? "Hoy" : date < today ? "Día pasado" : "Día próximo"}</p>
          <h2 className="mt-0.5 text-xl font-semibold">{longDate(date)}</h2>
          <p className="mt-1 text-sm text-white/60">{describeEvents(events)}</p>
        </div>
        {(spent > 0 || received > 0) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {received > 0 && (
              <span className={`${pill} ${TONES.success}`}>
                Recibido {formatMoney(received)}
              </span>
            )}
            {spent > 0 && (
              <span className={`${pill} ${TONES.neutral}`}>
                Gastado {formatMoney(spent)}
              </span>
            )}
          </div>
        )}
      </div>

      {events.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white/70">
            <Icon name="calendar" className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-semibold">Nada registrado este día</p>
          <p className="mt-1 text-xs text-white/55">Aquí aparecerán tus tareas, gastos, ingresos y suscripciones.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {events.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </ul>
      )}
    </GlassCard>
  )
}

export default DayDetail
