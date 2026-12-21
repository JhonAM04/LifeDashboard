import { useId } from "react"
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatDelta, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { axisTick, COLORS, GRID, lineCursor, REFERENCE, SURFACE } from "./chartTheme"
import FlowGradient from "./FlowGradient"
import { endDot } from "./endDot"

const X_TICKS = [1, 5, 10, 15, 20, 25, 30]

const money = (value) => (value == null ? null : formatMoney(value))

// Gasto acumulado día a día: mes actual contra el mes anterior.
// data: [{ day, current (null después del día de corte), previous (null si ese mes no tiene el día) }]
// total: gastado en el mes hasta hoy · changePercent: contra el mismo tramo del mes anterior (null si no hay base)
const SpendingPaceChart = ({ data, total, changePercent, currentLabel, previousLabel, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const lastIndex = data.reduce((acc, d, i) => (d.current != null ? i : acc), -1)
  const lastDay = data[lastIndex]?.day
  const empty = total === 0 && !data.some((d) => (d.previous ?? 0) > 0)

  const getRows = (row) => [
    { label: currentLabel, color: COLORS.expense, display: money(row.current) },
    { label: previousLabel, color: REFERENCE, display: money(row.previous) },
  ]

  const comparison =
    changePercent != null ? ` · ${formatDelta(changePercent)} vs. ${previousLabel.toLowerCase()} al día ${lastDay}` : ""

  return (
    <ChartCard
      title="Gasto acumulado del mes"
      subtitle={`${formatMoney(total)}${comparison}`}
      legend={[
        { label: currentLabel, color: COLORS.expense, shape: "line" },
        { label: previousLabel, color: REFERENCE, shape: "line" },
      ]}
      table={{
        columns: [
          { key: "day", label: "Día" },
          { key: "current", label: currentLabel, align: "right", format: (v) => money(v) ?? "—" },
          { key: "previous", label: previousLabel, align: "right", format: (v) => money(v) ?? "—" },
        ],
        rows: data,
      }}
      height={260}
      empty={empty}
      emptyText="Cuando registres gastos verás aquí cómo avanza tu mes frente al anterior."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={data} margin={{ top: 12, right: 14, bottom: 0, left: 0 }}>
          <defs>
            <FlowGradient id={`${uid}-line`} color={COLORS.expense} horizontal />
            <linearGradient id={`${uid}-wash`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.expense} stopOpacity={0.3} />
              <stop offset="100%" stopColor={COLORS.expense} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="day" ticks={X_TICKS} tickLine={false} axisLine={{ stroke: GRID }} tick={axisTick} />
          <YAxis
            domain={[0, (max) => Math.max(max, 10)]}
            tickFormatter={formatCompactCurrency}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={70}
          />
          <Tooltip
            cursor={lineCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} title={(row) => `Día ${row.day}`} />}
          />
          <Line
            dataKey="previous"
            type="monotone"
            stroke={REFERENCE}
            strokeWidth={2}
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 4, fill: REFERENCE, stroke: SURFACE, strokeWidth: 2 }}
          />
          <Area
            dataKey="current"
            type="monotone"
            stroke={`url(#${uid}-line)`}
            strokeWidth={2}
            strokeLinecap="round"
            fill={`url(#${uid}-wash)`}
            dot={endDot(lastIndex, COLORS.expense)}
            activeDot={{ r: 5, fill: COLORS.expense, stroke: SURFACE, strokeWidth: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default SpendingPaceChart
