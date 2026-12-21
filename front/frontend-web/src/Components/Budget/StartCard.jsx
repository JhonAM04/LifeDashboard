import { formatDate, formatMoney } from "../../Utils/Format"
import GlassCard from "../Dashboard/GlassCard"
import { COLORS } from "../Dashboard/chartTheme"
import Field from "../Field"
import Icon from "../Icon"
import Toggle from "./Toggle"

const sum = (items) => Math.round(items.reduce((total, item) => total + item.amount, 0) * 100) / 100

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

// Una parte del punto de partida: ícono con su color, nombre y monto
const Part = ({ icon, color, label, value, children }) => (
  <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: `${color}66` }}>
      <Icon name={icon} className="h-4.5 w-4.5" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs text-white/55">{label}</p>
      <p className="whitespace-nowrap text-base font-semibold text-white">{formatMoney(value)}</p>
    </div>
    {children}
  </div>
)

// Un interruptor con su explicación
const Option = ({ checked, onChange, label, description }) => (
  <div className="flex items-start justify-between gap-4">
    <div className="min-w-0">
      <p className="text-sm font-medium text-white/90">{label}</p>
      {description && <p className="mt-0.5 text-xs text-white/50">{description}</p>}
    </div>
    <Toggle checked={checked} onChange={onChange} label={label} />
  </div>
)

// Qué dice el historial del ritmo habitual
const habitHint = (habit) => {
  if (habit.failed) return "No pudimos leer tus últimos meses. Escribe tus números si quieres sumarlos."
  if (habit.months === 0) return "Aún no tienes un mes completo con movimientos. Escribe tus números si quieres sumarlos."
  return `Es el promedio de tus últimos ${habit.months === 1 ? "mes" : `${habit.months} meses`} (sin contar suscripciones, cuotas ni estados de cuenta importados). Puedes cambiarlo.`
}

// Con qué parte de la cuenta parte la calculadora: lo que tienes hoy, lo ya programado y, si el usuario quiere, su ritmo de siempre.
const StartCard = ({ budget, delay = 0 }) => {
  const { projection, includeSavings, includeScheduled, habit } = budget
  const { start, scheduled } = projection
  const incomesTotal = sum(scheduled.incomes)
  const chargesTotal = sum(scheduled.charges)
  const month = projection.months[0].label.toLowerCase()

  return (
    <GlassCard className="p-5 sm:p-6" delay={delay}>
      <h2 className="text-base font-semibold text-white">Tu punto de partida</h2>
      <p className="mt-0.5 text-sm text-white/55">Lo que tienes hoy y lo que ya está programado, tal como está en tu cuenta.</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Part icon="wallet" color={COLORS.income} label="Disponible" value={start.spendable} />
        <Part icon="lock" color={COLORS.savings} label="Ahorro" value={start.savings} />
      </div>

      <div className="mt-5 space-y-5 border-t border-white/10 pt-5">
        <Option
          checked={includeSavings}
          onChange={budget.setIncludeSavings}
          label="Contar mis ahorros"
          description={includeSavings ? "Se parte de tu disponible más tu ahorro." : "Solo se cuenta tu saldo disponible."}
        />

        <div className="space-y-3">
          <Option
            checked={includeScheduled}
            onChange={budget.setIncludeScheduled}
            label={`Contar lo ya programado hasta fin de ${month}`}
            description="Ingresos por recibir, suscripciones y cuotas (también los meses siguientes)."
          />
          {includeScheduled && (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
              <dl className="space-y-1">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-white/60">{plural(scheduled.incomes.length, "ingreso por recibir", "ingresos por recibir")}</dt>
                  <dd className="tabular-nums text-white/90">+ {formatMoney(incomesTotal)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-white/60">{plural(scheduled.charges.length, "pago de suscripción o cuota", "pagos de suscripciones y cuotas")}</dt>
                  <dd className="tabular-nums text-white/90">− {formatMoney(chargesTotal)}</dd>
                </div>
              </dl>

              {scheduled.incomes.length + scheduled.charges.length > 0 && (
                <details className="group mt-2 border-t border-white/10 pt-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs text-white/55 transition hover:text-white">
                    <Icon name="chevronRight" className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                    Ver el detalle
                  </summary>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {scheduled.incomes.map((item, i) => (
                      <li key={`in-${i}`} className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-white/70">
                          {formatDate(item.date)} · {item.title}
                          {item.late ? " · por confirmar" : ""}
                        </span>
                        <span className="shrink-0 tabular-nums text-white/90">+ {formatMoney(item.amount)}</span>
                      </li>
                    ))}
                    {scheduled.charges.map((item, i) => (
                      <li key={`out-${i}`} className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-white/70">
                          {formatDate(item.date)} · {item.title}
                          {item.late ? " · atrasado" : ""}
                        </span>
                        <span className="shrink-0 tabular-nums text-white/90">− {formatMoney(item.amount)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {scheduled.unknown > 0 && (
                <p className="mt-2 flex items-start gap-2 text-xs text-amber-200">
                  <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {plural(scheduled.unknown, "suscripción en otra moneda no se cuenta", "suscripciones en otra moneda no se cuentan")} porque hoy no hay tipo de cambio para
                  {scheduled.unknown === 1 ? " ella" : " ellas"}.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <Option
            checked={habit.enabled}
            onChange={budget.setHabitEnabled}
            label="Sumar mi ritmo habitual"
            description="Tus ingresos y gastos de siempre. Los gastos del día a día se restan desde hoy; los ingresos, desde el mes que viene."
          />
          {habit.enabled && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="habit-income"
                  label="Ingresos al mes"
                  icon="trendUp"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={habit.income}
                  onChange={(e) => budget.setHabitIncome(e.target.value)}
                />
                <Field
                  id="habit-spending"
                  label="Gastos al mes"
                  hint="Sin suscripciones ni cuotas"
                  icon="receipt"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={habit.spending}
                  onChange={(e) => budget.setHabitSpending(e.target.value)}
                />
              </div>
              <p className="text-xs text-white/45">{habitHint(habit)}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-white/10 pt-4">
        <p className="text-sm text-white/70">Te quedarían a fin de {month}, sin escenarios</p>
        <p className={`text-lg font-bold tabular-nums ${projection.summary.endBefore < 0 ? "text-rose-200" : "text-white"}`}>{formatMoney(projection.summary.endBefore)}</p>
      </div>
    </GlassCard>
  )
}

export default StartCard
