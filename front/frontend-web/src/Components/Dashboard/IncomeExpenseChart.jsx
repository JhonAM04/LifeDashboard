import { useId } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { axisTick, barCursor, COLORS, GRID } from "./chartTheme"
import FlowGradient from "./FlowGradient"

// Comparativa de ingresos y gastos por mes. data: [{ month, income, expense }]
const IncomeExpenseChart = ({ data, subtitle, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const rows = data.map((d) => ({ ...d, balance: d.income - d.expense }))
  const empty = rows.every((r) => r.income === 0 && r.expense === 0)

  const getRows = (row) => [
    { label: "Ingresos", color: COLORS.income, display: formatMoney(row.income) },
    { label: "Gastos", color: COLORS.expense, display: formatMoney(row.expense) },
    { label: "Balance", color: COLORS.savings, display: formatMoney(row.balance) },
  ]

  return (
    <ChartCard
      title="Ingresos vs. gastos"
      subtitle={subtitle}
      legend={[
        { label: "Ingresos", color: COLORS.income },
        { label: "Gastos", color: COLORS.expense },
      ]}
      table={{
        columns: [
          { key: "month", label: "Mes" },
          { key: "income", label: "Ingresos", align: "right", format: formatMoney },
          { key: "expense", label: "Gastos", align: "right", format: formatMoney },
          { key: "balance", label: "Balance", align: "right", format: formatMoney },
        ],
        rows,
      }}
      height={260}
      empty={empty}
      emptyText="Registra ingresos y gastos para comparar tus últimos meses."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={rows} margin={{ top: 12, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="30%">
          <defs>
            <FlowGradient id={`${uid}-income`} color={COLORS.income} />
            <FlowGradient id={`${uid}-expense`} color={COLORS.expense} duration={9} />
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: GRID }} tick={axisTick} />
          <YAxis tickFormatter={formatCompactCurrency} tickLine={false} axisLine={false} tick={axisTick} width={70} />
          <Tooltip
            cursor={barCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} />}
          />
          <Bar
            dataKey="income"
            fill={`url(#${uid}-income)`}
            fillOpacity={0.92}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fillOpacity: 1 }}
          />
          <Bar
            dataKey="expense"
            fill={`url(#${uid}-expense)`}
            fillOpacity={0.92}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fillOpacity: 1 }}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export default IncomeExpenseChart
