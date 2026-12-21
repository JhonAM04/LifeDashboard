import { useId } from "react"
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatDelta, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { barCursor, COLORS, INK } from "./chartTheme"
import FlowGradient from "./FlowGradient"

// Detalle de gastos por categoría. data: [{ name, amount }]
// Una sola serie: todas las barras llevan el mismo color y el valor va en la punta.
// changePercent: total del mes contra el mes anterior (null si no hay base), con comparisonLabel como texto.
const ExpenseBreakdownChart = ({ data, subtitle, changePercent, comparisonLabel, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const total = data.reduce((sum, d) => sum + d.amount, 0)
  const rows = [...data].sort((a, b) => b.amount - a.amount).map((d) => ({ ...d, share: total > 0 ? (d.amount / total) * 100 : 0 }))

  const getRows = (row) => [
    { label: "Monto", color: COLORS.expense, display: formatMoney(row.amount) },
    { label: "Del total", color: COLORS.expense, display: `${row.share.toFixed(1).replace(".", ",")} %` },
  ]

  return (
    <ChartCard
      title="Gastos por categoría"
      subtitle={`${subtitle} · ${formatMoney(total)}${changePercent != null ? ` · ${formatDelta(changePercent)} ${comparisonLabel}` : ""}`}
      table={{
        columns: [
          { key: "name", label: "Categoría" },
          { key: "amount", label: "Monto", align: "right", format: formatMoney },
          { key: "share", label: "% del total", align: "right", format: (v) => `${v.toFixed(1).replace(".", ",")} %` },
        ],
        rows,
      }}
      height={260}
      empty={total === 0}
      emptyText="Aún no tienes gastos este mes. Cuando los registres verás en qué categorías se van."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 70, bottom: 4, left: 0 }} barCategoryGap={10}>
          <defs>
            <FlowGradient id={`${uid}-bar`} color={COLORS.expense} horizontal duration={9} />
          </defs>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={100}
            tick={{ fill: INK.secondary, fontSize: 12 }}
          />
          <Tooltip
            cursor={barCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} title={(row) => row.name} />}
          />
          <Bar
            dataKey="amount"
            fill={`url(#${uid}-bar)`}
            fillOpacity={0.92}
            radius={[0, 4, 4, 0]}
            barSize={14}
            activeBar={{ fillOpacity: 1 }}
          >
            <LabelList dataKey="amount" position="right" formatter={formatCompactCurrency} fill={INK.secondary} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default ExpenseBreakdownChart
