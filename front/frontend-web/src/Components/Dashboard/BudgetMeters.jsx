import { useEffect, useState } from "react"
import { formatCompactCurrency, formatCurrency } from "../../Utils/Format"
import Icon from "../Icon"
import ChartCard from "./ChartCard"
import { COLORS, lighten, STATUS } from "./chartTheme"

const WARNING_AT = 85

// El color del relleno indica el estado; el track es un tono suave del mismo color.
const getState = (pct) => {
  if (pct > 100) return { color: STATUS.critical, label: "Excedido", textClass: "text-rose-200" }
  if (pct >= WARNING_AT) return { color: STATUS.warning, label: "Cerca del límite", textClass: "text-amber-200" }
  return { color: COLORS.expense, label: null, textClass: "" }
}

// Control de gastos: lo gastado contra el presupuesto de cada categoría.
// data: [{ name, spent, budget }]
const BudgetMeters = ({ data, subtitle, className, delay }) => {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const rows = data.map((d) => ({ ...d, pct: Math.round((d.spent / d.budget) * 100) }))

  return (
    <ChartCard
      title="Control de presupuesto"
      subtitle={subtitle}
      table={{
        columns: [
          { key: "name", label: "Categoría" },
          { key: "spent", label: "Gastado", align: "right", format: formatCurrency },
          { key: "budget", label: "Presupuesto", align: "right", format: formatCurrency },
          { key: "pct", label: "Usado", align: "right", format: (v) => `${v} %` },
        ],
        rows,
      }}
      height={260}
      className={className}
      delay={delay}
    >
      <ul className="flex h-full flex-col justify-between">
        {rows.map((row) => {
          const state = getState(row.pct)
          return (
            <li key={row.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="min-w-0 truncate text-white/90">
                  {row.name}
                  <span className="ml-2 text-xs text-white/45">
                    {formatCompactCurrency(row.spent)} / {formatCompactCurrency(row.budget)}
                  </span>
                </p>
                <p className="flex shrink-0 items-center gap-1.5">
                  {state.label && (
                    <span className={`flex items-center gap-1 text-xs ${state.textClass}`}>
                      <Icon name="alert" className="h-3.5 w-3.5" />
                      {state.label}
                    </span>
                  )}
                  <span className="font-semibold text-white">{row.pct} %</span>
                </p>
              </div>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full"
                style={{ backgroundColor: `${state.color}33` }}
                role="progressbar"
                aria-label={`${row.name}: ${row.pct} % del presupuesto`}
                aria-valuenow={row.pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="relative h-full overflow-hidden rounded-full transition-[width] duration-1000 ease-out"
                  style={{
                    width: mounted ? `${Math.min(row.pct, 100)}%` : "0%",
                    background: `linear-gradient(90deg, ${state.color}, ${lighten(state.color, 0.3)})`,
                  }}
                >
                  <span className="absolute inset-y-0 left-0 w-1/3 animate-shimmer bg-linear-to-r from-transparent via-white/45 to-transparent motion-reduce:hidden" />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </ChartCard>
  )
}

export default BudgetMeters
