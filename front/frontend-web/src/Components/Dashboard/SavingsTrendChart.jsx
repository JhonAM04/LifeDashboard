import { useId } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { axisTick, COLORS, GRID, lineCursor, SURFACE } from "./chartTheme"
import FlowGradient from "./FlowGradient"
import { endDot } from "./endDot"

// Ahorro acumulado mes a mes. data: [{ month, saved, total }]
const SavingsTrendChart = ({ data, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const last = data[data.length - 1]

  const getRows = (row) => [
    { label: "Acumulado", color: COLORS.savings, display: formatMoney(row.total) },
    { label: "Ahorrado en el mes", color: COLORS.savings, display: formatMoney(row.saved) },
  ]

  return (
    <ChartCard
      title="Ahorro acumulado"
      subtitle={`${formatMoney(last.total)} · ${formatMoney(Math.abs(last.saved))} ${last.saved >= 0 ? "ahorrados" : "retirados"} este mes`}
      table={{
        columns: [
          { key: "month", label: "Mes" },
          { key: "saved", label: "Ahorrado", align: "right", format: formatMoney },
          { key: "total", label: "Acumulado", align: "right", format: formatMoney },
        ],
        rows: data,
      }}
      height={240}
      empty={data.every((p) => p.total === 0)}
      emptyText="Cuando tengas dinero en tu ahorro verás aquí cómo crece mes a mes."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={data} margin={{ top: 12, right: 14, bottom: 0, left: 0 }}>
          <defs>
            <FlowGradient id={`${uid}-line`} color={COLORS.savings} horizontal />
            <linearGradient id={`${uid}-wash`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.savings} stopOpacity={0.32} />
              <stop offset="100%" stopColor={COLORS.savings} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: GRID }} tick={axisTick} />
          <YAxis tickFormatter={formatCompactCurrency} tickLine={false} axisLine={false} tick={axisTick} width={70} />
          <Tooltip
            cursor={lineCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} />}
          />
          <Area
            dataKey="total"
            type="monotone"
            stroke={`url(#${uid}-line)`}
            strokeWidth={2}
            strokeLinecap="round"
            fill={`url(#${uid}-wash)`}
            dot={endDot(data.length - 1, COLORS.savings)}
            activeDot={{ r: 5, fill: COLORS.savings, stroke: SURFACE, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default SavingsTrendChart
