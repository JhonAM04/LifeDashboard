import { INSTALLMENTS_MAX, INSTALLMENTS_MIN } from "../../Utils/Installments"
import { SCENARIO_TYPES } from "../../Utils/Budget"
import Field from "../Field"
import Icon from "../Icon"
import Segmented from "../Segmented"
import Toggle from "./Toggle"

const REPEATS = [
  { value: "once", label: "Una vez" },
  { value: "monthly", label: "Cada mes" },
]

const AMOUNT_LABEL = {
  oneOff: "Monto",
  monthlyExpense: "Monto al mes",
  income: "Monto",
  installments: "Precio total",
}

// Cuándo pasa, según el tipo (y, en un ingreso, si es de una vez o mensual)
const monthLabel = (scenario) => {
  if (scenario.type === "oneOff") return "¿Cuándo lo pagas?"
  if (scenario.type === "installments") return "Primera cuota"
  if (scenario.type === "income" && scenario.repeat === "once") return "¿Cuándo llega?"
  return "Desde cuándo"
}

// Un escenario ficticio: pocos datos, un interruptor para contarlo o no y, abajo, lo que pesa. Nada de esto se guarda.
//   item: lo que la proyección sabe de este escenario ({ plan, now, total }) · notes: sus líneas de resumen
//   choices: los meses entre los que elegir · horizon: hasta qué mes llega la proyección que se está viendo
const ScenarioCard = ({ scenario, item, notes, choices, horizon, autoFocus, onChange, onRemove }) => {
  const meta = SCENARIO_TYPES[scenario.type]
  const set = (e) => onChange({ [e.target.name]: e.target.value })
  const { plan } = item
  const beyond = plan.from > horizon

  return (
    <li className={`rounded-2xl border border-white/15 bg-white/5 p-4 transition ${scenario.enabled ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/85">
          <Icon name={meta.icon} className="h-4.5 w-4.5" />
        </span>
        <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{meta.label}</h3>
        <Toggle
          checked={scenario.enabled}
          onChange={(enabled) => onChange({ enabled })}
          label={scenario.enabled ? `Dejar de contar: ${meta.label}` : `Contar: ${meta.label}`}
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar escenario: ${meta.label}`}
          title="Quitar"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-rose-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Icon name="trash" className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {scenario.type === "income" && (
          <Segmented options={REPEATS} value={scenario.repeat} onChange={(repeat) => onChange({ repeat })} label="Cada cuánto llega" />
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id={`${scenario.id}-amount`}
            name="amount"
            label={scenario.type === "income" && scenario.repeat === "monthly" ? "Monto al mes" : AMOUNT_LABEL[scenario.type]}
            icon="wallet"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={scenario.amount}
            onChange={set}
            autoFocus={autoFocus}
          />
          <Field
            as="select"
            id={`${scenario.id}-month`}
            name="month"
            label={monthLabel(scenario)}
            icon="calendar"
            value={scenario.month}
            onChange={set}
          >
            {choices.map((choice) => (
              <option key={choice.value} value={choice.value} className="bg-slate-900">
                {choice.label}
              </option>
            ))}
          </Field>
        </div>

        {scenario.type === "installments" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id={`${scenario.id}-count`}
              name="count"
              label="Número de cuotas"
              icon="repeat"
              type="number"
              inputMode="numeric"
              step="1"
              min={INSTALLMENTS_MIN}
              max={INSTALLMENTS_MAX}
              placeholder="Ej. 12"
              value={scenario.count}
              onChange={set}
            />
            <Field
              id={`${scenario.id}-tea`}
              name="tea"
              label="Interés (TEA)"
              hint="Opcional"
              icon="trendUp"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0 = sin intereses"
              value={scenario.tea}
              onChange={set}
            />
          </div>
        )}
      </div>

      {plan.error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-xs text-rose-200">
          <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {plan.error}
        </p>
      )}

      {notes.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-xs text-white/60" aria-live="polite">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {beyond && plan.ready && (
        <p className="mt-2 flex items-start gap-2 text-xs text-amber-200">
          <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Empieza después del periodo que estás viendo, así que todavía no cuenta en el resultado.
        </p>
      )}
    </li>
  )
}

export default ScenarioCard
