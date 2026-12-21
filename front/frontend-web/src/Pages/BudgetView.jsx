import { useState } from "react"
import ResultCard from "../Components/Budget/ResultCard"
import ScenarioCard from "../Components/Budget/ScenarioCard"
import StartCard from "../Components/Budget/StartCard"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import useBudget from "../Hooks/UseBudget"
import { monthChoices, SCENARIO_ORDER, SCENARIO_TYPES } from "../Utils/Budget"

const Loading = () => (
  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]" aria-busy="true" aria-label="Cargando">
    <div className="space-y-6">
      <div className="h-80 animate-pulse rounded-3xl bg-white/10" />
      <div className="h-48 animate-pulse rounded-3xl bg-white/10" />
    </div>
    <div className="h-96 animate-pulse rounded-3xl bg-white/10" />
  </div>
)

const BudgetView = () => {
  const budget = useBudget()
  const [focusId, setFocusId] = useState(null)
  const { projection } = budget

  const choices = projection ? monthChoices(budget.today) : []

  const add = (type) => setFocusId(budget.addScenario(type))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <p className="text-sm text-white/55">Prueba una compra o un gasto antes de hacerlo</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">¿Me alcanza?</h1>
      </header>

      {budget.error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          <span>No se pudo cargar tu cuenta. {budget.error}</span>
          <button
            type="button"
            onClick={budget.reload}
            disabled={budget.refreshing}
            className="cursor-pointer rounded-lg border border-rose-200/40 px-3 py-1 text-xs font-semibold transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            {budget.refreshing ? "Reintentando..." : "Reintentar"}
          </button>
        </div>
      )}

      {budget.loading && <Loading />}

      {projection && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
          <div className="space-y-6">
            <StartCard budget={budget} delay={60} />

            <GlassCard className="p-5 sm:p-6" delay={120}>
              <h2 className="text-base font-semibold text-white">Escenarios</h2>
              <p className="mt-0.5 text-sm text-white/55">
                Inventa lo que quieras probar. Enciende o apaga cada uno para comparar; nada se guarda en tus datos reales.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {SCENARIO_ORDER.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => add(type)}
                    title={SCENARIO_TYPES[type].help}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm font-medium text-white/90 transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    <Icon name="plus" className="h-4 w-4 shrink-0" />
                    <span className="truncate">{SCENARIO_TYPES[type].label}</span>
                  </button>
                ))}
              </div>

              {budget.scenarios.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-white/15 px-4 py-6 text-center text-sm text-white/50">
                  Aún no probaste nada. Agrega un gasto, un ingreso o una compra a cuotas y mira si te alcanza.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {budget.scenarios.map((scenario) => (
                    <ScenarioCard
                      key={scenario.id}
                      scenario={scenario}
                      item={projection.scenarios.find((s) => s.id === scenario.id)}
                      notes={budget.notesFor(projection.scenarios.find((s) => s.id === scenario.id))}
                      choices={choices}
                      horizon={budget.horizon}
                      autoFocus={scenario.id === focusId}
                      onChange={(changes) => budget.updateScenario(scenario.id, changes)}
                      onRemove={() => budget.removeScenario(scenario.id)}
                    />
                  ))}
                </ul>
              )}
            </GlassCard>
          </div>

          <div className="order-first lg:sticky lg:top-28 lg:order-none">
            <ResultCard budget={budget} delay={90} />
          </div>
        </div>
      )}
    </div>
  )
}

export default BudgetView
