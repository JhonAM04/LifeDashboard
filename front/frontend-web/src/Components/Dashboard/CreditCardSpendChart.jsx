import { useId } from "react"
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { barCursor, COLORS, INK } from "./chartTheme"
import FlowGradient from "./FlowGradient"

const PERIODS = [
  { value: 1, label: "Este mes", subtitle: "Este mes, hasta hoy" },
  { value: 3, label: "3 meses", subtitle: "Los últimos 3 meses" },
  { value: 12, label: "12 meses", subtitle: "Los últimos 12 meses" },
]

// Elige el periodo del gráfico: los mismos botones que en Gastos e ingresos por banco (comparten los datos y el periodo).
const PeriodPicker = ({ months, onChange }) => (
  <div role="group" aria-label="Periodo del gráfico" className="flex shrink-0 rounded-full border border-white/15 bg-black/20 p-0.5">
    {PERIODS.map((period) => (
      <button
        key={period.value}
        type="button"
        aria-pressed={months === period.value}
        onClick={() => onChange(period.value)}
        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition ${
          months === period.value ? "bg-white/20 text-white" : "text-white/55 hover:text-white/85"
        }`}
      >
        {period.label}
      </button>
    ))}
  </div>
)

// Con qué tarjeta se gastó más en el periodo elegido. rows viene de Utils/CreditCardInsights.creditCardSpendRows.
const CreditCardSpendChart = ({ rows, months, onMonths, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const empty = rows.length === 0
  const period = PERIODS.find((p) => p.value === months) ?? PERIODS[0]
  const total = rows.reduce((sum, r) => sum + r.amount, 0)

  const getRows = (row) => [
    { label: "Gastado", color: COLORS.expense, display: formatMoney(row.amount) },
    { label: "Del total en tarjetas", color: COLORS.expense, display: `${row.share.toFixed(1).replace(".", ",")} %` },
  ]

  return (
    <ChartCard
      title="Qué tarjeta usas más"
      subtitle={!empty ? `${period.subtitle} · gastaste ${formatMoney(total)} con tarjeta` : period.subtitle}
      table={{
        columns: [
          { key: "name", label: "Tarjeta" },
          { key: "amount", label: "Gastado", align: "right", format: formatMoney },
          { key: "share", label: "% del total", align: "right", format: (v) => `${v.toFixed(1).replace(".", ",")} %` },
        ],
        rows,
      }}
      actions={<PeriodPicker months={months} onChange={onMonths} />}
      height={Math.max(rows.length * 44, 160)}
      empty={empty}
      emptyText="Cuando registres o importes gastos con tarjeta, verás aquí cuál usas más."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 70, bottom: 4, left: 0 }} barCategoryGap={10}>
          <defs>
            <FlowGradient id={`${uid}-bar`} color={COLORS.expense} horizontal duration={9} />
          </defs>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={100} tick={{ fill: INK.secondary, fontSize: 12 }} />
          <Tooltip
            cursor={barCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} title={(row) => row.name} />}
          />
          <Bar dataKey="amount" fill={`url(#${uid}-bar)`} fillOpacity={0.92} radius={[0, 4, 4, 0]} barSize={14} activeBar={{ fillOpacity: 1 }}>
            <LabelList dataKey="amount" position="right" formatter={formatCompactCurrency} fill={INK.secondary} fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default CreditCardSpendChart
