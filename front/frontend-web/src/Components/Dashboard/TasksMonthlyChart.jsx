import { useId } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { axisTick, barCursor, COLORS, GRID } from "./chartTheme"
import FlowGradient from "./FlowGradient"

// Tareas creadas vs. completadas por mes. data: [{ month, created, completed }]
const TasksMonthlyChart = ({ data, subtitle, className, delay }) => {
  const uid = useId().replace(/:/g, "")

  const getRows = (row) => [
    { label: "Creadas", color: COLORS.tasksCreated, display: String(row.created) },
    { label: "Completadas", color: COLORS.tasksDone, display: String(row.completed) },
    { label: "Cumplimiento", color: COLORS.tasksDone, display: row.created > 0 ? `${Math.round((row.completed / row.created) * 100)} %` : null },
  ]

  return (
    <ChartCard
      title="Tareas por mes"
      subtitle={subtitle}
      legend={[
        { label: "Creadas", color: COLORS.tasksCreated },
        { label: "Completadas", color: COLORS.tasksDone },
      ]}
      table={{
        columns: [
          { key: "month", label: "Mes" },
          { key: "created", label: "Creadas", align: "right" },
          { key: "completed", label: "Completadas", align: "right" },
        ],
        rows: data,
      }}
      height={260}
      empty={data.every((m) => m.created === 0 && m.completed === 0)}
      emptyText="Crea y completa tareas para ver tu avance mes a mes."
      className={className}
      delay={delay}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="30%">
          <defs>
            <FlowGradient id={`${uid}-created`} color={COLORS.tasksCreated} />
            <FlowGradient id={`${uid}-done`} color={COLORS.tasksDone} duration={9} />
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: GRID }} tick={axisTick} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} width={32} />
          <Tooltip
            cursor={barCursor}
            wrapperStyle={{ outline: "none", zIndex: 30 }}
            content={<ChartTooltip getRows={getRows} />}
          />
          <Bar
            dataKey="created"
            fill={`url(#${uid}-created)`}
            fillOpacity={0.92}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fillOpacity: 1 }}
          />
          <Bar
            dataKey="completed"
            fill={`url(#${uid}-done)`}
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

export default TasksMonthlyChart
