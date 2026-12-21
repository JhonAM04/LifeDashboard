import { HORIZONS } from "../../Utils/Budget"
import { formatMoney } from "../../Utils/Format"
import GlassCard from "../Dashboard/GlassCard"
import { COLORS, STATUS } from "../Dashboard/chartTheme"
import Icon from "../Icon"
import Segmented from "../Segmented"

const TONES = {
  success: { box: "border-emerald-300/30 bg-emerald-500/15", icon: "bg-emerald-500/30 text-emerald-100" },
  danger: { box: "border-rose-300/30 bg-rose-500/15", icon: "bg-rose-500/30 text-rose-100" },
}

const HORIZON_OPTIONS = HORIZONS.map((months) => ({ value: String(months), label: `${months} meses` }))

// Veredicto: la respuesta a "¿me alcanza?" (el ícono y el texto lo dicen, no solo el color)
export const Verdict = ({ verdict }) => {
  const tone = TONES[verdict.tone]
  return (
    <div role="status" aria-live="polite" className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${tone.box}`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone.icon}`}>
        <Icon name={verdict.icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight text-white">{verdict.title}</p>
        <p className="mt-1 text-sm text-white/75">{verdict.detail}</p>
      </div>
    </div>
  )
}

// La escala común de las barras: del menor saldo (o 0) al mayor (o 0), con el cero marcado
const scaleOf = (months) => {
  const values = months.flatMap((m) => [m.before, m.after, 0])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  return { span, zero: (-min / span) * 100, hasNegative: min < 0 }
}

// Posición de una barra: parte del cero y se extiende a la derecha (saldo a favor) o a la izquierda (en rojo)
const barStyle = (value, scale, color) => {
  const width = Math.max((Math.abs(value) / scale.span) * 100, value === 0 ? 0 : 0.8)
  const left = value >= 0 ? scale.zero : scale.zero - width
  return { left: `${left}%`, width: `${width}%`, backgroundColor: color }
}

const Row = ({ month, scale, compare }) => {
  const red = month.after < 0
  const changed = compare && month.before !== month.after
  const label = month.offset === 0 ? `${month.long} · fin de mes` : month.long

  return (
    <li className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-white/80">{label}</span>
        <span className={`flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold tabular-nums ${red ? "text-rose-200" : "text-white"}`}>
          {red && <Icon name="alert" className="h-3.5 w-3.5" />}
          {formatMoney(month.after)}
        </span>
      </div>

      <div className="relative mt-2 space-y-0.5" aria-hidden="true">
        {changed && (
          <div className="relative h-1.5">
            <span className="absolute inset-y-0 rounded-sm bg-white/30" style={barStyle(month.before, scale, undefined)} />
          </div>
        )}
        <div className="relative h-2.5">
          <span className="absolute inset-y-0 rounded-sm" style={barStyle(month.after, scale, red ? STATUS.critical : COLORS.tasksCreated)} />
        </div>
        {scale.hasNegative && <span className="absolute inset-y-0 w-px bg-white/40" style={{ left: `${scale.zero}%` }} />}
      </div>

      {(changed || red) && (
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-white/50">
          {changed && <span>Antes {formatMoney(month.before)}</span>}
          {red && <span className="text-rose-200">En rojo</span>}
        </p>
      )}
    </li>
  )
}

// El resultado en vivo: el veredicto, cuánto queda a fin de mes antes y después de los escenarios, y los meses que vienen.
const ResultCard = ({ budget, delay = 0 }) => {
  const { projection, verdict, horizon } = budget
  const { summary, months } = projection
  const compare = summary.activeCount > 0
  const diff = Math.round((summary.endAfter - summary.endBefore) * 100) / 100
  const scale = scaleOf(months)
  const currentMonth = months[0].label.toLowerCase()

  return (
    <GlassCard className="p-5 sm:p-6" delay={delay}>
      <h2 className="text-base font-semibold text-white">¿Me alcanza?</h2>

      <div className="mt-4">
        <Verdict verdict={verdict} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <dt className="text-xs text-white/55">Fin de {currentMonth}, antes</dt>
          <dd className={`mt-0.5 text-base font-semibold tabular-nums ${summary.endBefore < 0 ? "text-rose-200" : "text-white"}`}>{formatMoney(summary.endBefore)}</dd>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <dt className="text-xs text-white/55">Fin de {currentMonth}, después</dt>
          <dd className={`mt-0.5 text-base font-semibold tabular-nums ${summary.endAfter < 0 ? "text-rose-200" : "text-white"}`}>{formatMoney(summary.endAfter)}</dd>
          {compare && diff !== 0 && (
            <dd className="text-xs tabular-nums text-white/50">
              {diff > 0 ? "+" : "−"}
              {formatMoney(Math.abs(diff))}
            </dd>
          )}
        </div>
      </dl>

      <div className="mt-6 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">Lo que te quedaría mes a mes</h3>
        <div className="w-44 shrink-0">
          <Segmented options={HORIZON_OPTIONS} value={String(horizon)} onChange={(value) => budget.setHorizon(Number(value))} label="Meses a proyectar" />
        </div>
      </div>

      {compare && (
        <p className="mt-2 flex items-center gap-4 text-xs text-white/55">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: COLORS.tasksCreated }} />
            Con tus escenarios
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-white/30" />
            Antes
          </span>
        </p>
      )}

      <ul className="mt-2 divide-y divide-white/10">
        {months.map((month) => (
          <Row key={month.key} month={month} scale={scale} compare={compare} />
        ))}
      </ul>

      <p className="mt-3 text-xs text-white/45">
        Es una estimación con lo que tienes y lo que escribas aquí; nada se guarda en tus datos reales.
        {!budget.habit.enabled && " Sin tu ritmo habitual no cuenta tus gastos del día a día ni tus próximos ingresos: actívalo para una proyección más realista."}
      </p>
    </GlassCard>
  )
}

export default ResultCard
