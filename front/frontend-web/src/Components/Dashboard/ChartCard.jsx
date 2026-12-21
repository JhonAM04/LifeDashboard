import { useState } from "react"
import Icon from "../Icon"
import ChartLegend from "./ChartLegend"
import GlassCard from "./GlassCard"

// table: { columns: [{ key, label, format?, align? }], rows } -> vista de tabla equivalente al gráfico.
const DataTable = ({ columns, rows }) => (
  <div className="h-full overflow-auto">
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          {columns.map((c) => (
            <th key={c.key} className={`py-2 pr-4 font-medium ${c.align === "right" ? "text-right" : ""}`}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-white/5 last:border-0">
            {columns.map((c) => (
              <td
                key={c.key}
                className={`py-2 pr-4 text-white/85 ${c.align === "right" ? "text-right tabular-nums" : ""}`}
              >
                {c.format ? c.format(row[c.key]) : row[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

// empty: en vez del gráfico muestra emptyText (cuando todavía no hay datos que dibujar).
// actions: controles extra del encabezado (por ejemplo el selector de periodo)
const ChartCard = ({ title, subtitle, legend, table, height, empty = false, emptyText, actions, children, className = "", delay = 0 }) => {
  const [showTable, setShowTable] = useState(false)

  return (
    <GlassCard className={`p-5 sm:p-6 ${className}`} delay={delay} role="group" aria-label={title}>
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-white/55">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {table && !empty && (
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              aria-pressed={showTable}
              aria-label={showTable ? "Ver gráfico" : "Ver tabla"}
              title={showTable ? "Ver gráfico" : "Ver tabla"}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              <Icon name={showTable ? "chart" : "table"} className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </header>

      {legend && !showTable && !empty && <ChartLegend items={legend} />}

      <div className="mt-4" style={height ? { height } : undefined}>
        {empty ? (
          <div className="flex h-full min-h-32 flex-col items-center justify-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white/60">
              <Icon name="chart" className="h-6 w-6" />
            </span>
            <p className="mt-3 max-w-xs text-sm text-white/55">{emptyText ?? "Aún no hay datos para mostrar."}</p>
          </div>
        ) : showTable ? (
          <DataTable {...table} />
        ) : (
          children
        )}
      </div>
    </GlassCard>
  )
}

export default ChartCard
