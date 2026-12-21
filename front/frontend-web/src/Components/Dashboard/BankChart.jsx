import { useId } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { formatCompactCurrency, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { axisTick, barCursor, COLORS, GRID } from "./chartTheme"
import FlowGradient from "./FlowGradient"

const PERIODS = [
  { value: 1, label: "Este mes", subtitle: "Este mes, hasta hoy" },
  { value: 3, label: "3 meses", subtitle: "Los últimos 3 meses" },
  { value: 12, label: "12 meses", subtitle: "Los últimos 12 meses" },
]

const MAX_BANKS = 8

const shortName = (name) => (name.length > 12 ? `${name.slice(0, 11)}…` : name)

// Muestra los 8 bancos con más movimiento y junta el resto en "Otros"
const toRows = (banks) => {
  const rows = banks.map((b) => ({ name: b.name, expense: b.expenses, income: b.income }))
  if (rows.length <= MAX_BANKS) return rows

  const rest = rows.slice(MAX_BANKS - 1)
  return [
    ...rows.slice(0, MAX_BANKS - 1),
    { name: "Otros", expense: rest.reduce((s, r) => s + r.expense, 0), income: rest.reduce((s, r) => s + r.income, 0) },
  ]
}

// Elige el periodo del gráfico: pequeños botones en el encabezado de la tarjeta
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

// Con qué banco se gastó más y a cuál llegó más dinero. data es la respuesta de /dashboard/by-bank.
const BankChart = ({ data, months, onMonths, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const rows = data ? toRows(data.banks) : []
  const empty = rows.length === 0
  const onlyUnassigned = data && data.banks.length === 1 && data.banks[0].bankId == null && data.banks[0].creditCardId == null
  const period = PERIODS.find((p) => p.value === months) ?? PERIODS[0]

  const getRows = (row) => [
    { label: "Gastos", color: COLORS.expense, display: formatMoney(row.expense) },
    { label: "Ingresos", color: COLORS.income, display: formatMoney(row.income) },
  ]

  return (
    <ChartCard
      title="Gastos e ingresos por banco y tarjeta"
      subtitle={
        data && !empty
          ? `${period.subtitle} · gastaste ${formatMoney(data.expensesTotal)} y recibiste ${formatMoney(data.incomeTotal)}`
          : period.subtitle
      }
      legend={[
        { label: "Gastos", color: COLORS.expense },
        { label: "Ingresos", color: COLORS.income },
      ]}
      table={{
        columns: [
          { key: "name", label: "Banco / Tarjeta" },
          { key: "expense", label: "Gastos", align: "right", format: formatMoney },
          { key: "income", label: "Ingresos", align: "right", format: formatMoney },
        ],
        rows,
      }}
      actions={<PeriodPicker months={months} onChange={onMonths} />}
      height={onlyUnassigned ? 300 : 260}
      empty={empty}
      emptyText="Elige un banco al registrar tus gastos e ingresos y verás desde dónde gastas y adónde te llega el dinero."
      className={className}
      delay={delay}
    >
      <div className="flex h-full flex-col">
        {onlyUnassigned && (
          <p className="mb-2 text-xs text-white/55">
            Todo está sin banco todavía: elige uno al registrar un gasto o un ingreso para ver el detalle aquí.
          </p>
        )}
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={rows} margin={{ top: 12, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="30%">
              <defs>
                <FlowGradient id={`${uid}-expense`} color={COLORS.expense} duration={9} />
                <FlowGradient id={`${uid}-income`} color={COLORS.income} />
              </defs>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: GRID }} tick={axisTick} tickFormatter={shortName} interval={0} />
              <YAxis tickFormatter={formatCompactCurrency} tickLine={false} axisLine={false} tick={axisTick} width={70} />
              <Tooltip cursor={barCursor} wrapperStyle={{ outline: "none", zIndex: 30 }} content={<ChartTooltip getRows={getRows} />} />
              <Bar dataKey="expense" fill={`url(#${uid}-expense)`} fillOpacity={0.92} radius={[4, 4, 0, 0]} maxBarSize={32} activeBar={{ fillOpacity: 1 }} />
              <Bar dataKey="income" fill={`url(#${uid}-income)`} fillOpacity={0.92} radius={[4, 4, 0, 0]} maxBarSize={32} activeBar={{ fillOpacity: 1 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </ChartCard>
  )
}

export default BankChart
