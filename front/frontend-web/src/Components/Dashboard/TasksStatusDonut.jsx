import { useId, useState } from "react"
import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import ChartCard from "./ChartCard"
import ChartTooltip from "./ChartTooltip"
import { COLORS } from "./chartTheme"
import FlowGradient from "./FlowGradient"

const STATUS_COLORS = {
  done: COLORS.tasksDone,
  pending: COLORS.tasksPending,
  overdue: COLORS.tasksOverdue,
}

// Estado de las tareas del periodo. data: [{ key: "done" | "pending" | "overdue", name, value }]
const TasksStatusDonut = ({ data, subtitle, className, delay }) => {
  const uid = useId().replace(/:/g, "")
  const [activeIndex, setActiveIndex] = useState(null)

  const items = data.map((d) => ({ ...d, color: STATUS_COLORS[d.key] }))
  const total = items.reduce((sum, d) => sum + d.value, 0)
  const done = items.find((d) => d.key === "done")
  const percent = (value) => (total > 0 ? Math.round((value / total) * 100) : 0)
  const shown = activeIndex != null ? items[activeIndex] : null

  const center = shown
    ? { big: String(shown.value), small: `${shown.name.toLowerCase()} · ${percent(shown.value)} %` }
    : { big: `${percent(done.value)} %`, small: "completadas" }

  const getRows = (row) => [
    { label: row.name, color: row.color, display: String(row.value) },
    { label: "Del total", color: row.color, display: `${percent(row.value)} %` },
  ]

  return (
    <ChartCard
      title="Estado de las tareas"
      subtitle={`${subtitle} · ${total} tareas`}
      legend={items.map((d) => ({ label: d.name, color: d.color, value: d.value }))}
      table={{
        columns: [
          { key: "name", label: "Estado" },
          { key: "value", label: "Tareas", align: "right" },
        ],
        rows: items,
      }}
      height={260}
      empty={total === 0}
      emptyText="Este mes todavía no creaste tareas."
      className={className}
      delay={delay}
    >
      <div className="relative h-full">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <defs>
              {items.map((d) => (
                <FlowGradient key={d.key} id={`${uid}-${d.key}`} color={d.color} duration={10} />
              ))}
            </defs>
            <Tooltip wrapperStyle={{ outline: "none", zIndex: 30 }} content={<ChartTooltip getRows={getRows} />} />
            <Pie
              data={items.map((d) => ({ ...d, fill: `url(#${uid}-${d.key})` }))}
              dataKey="value"
              nameKey="name"
              innerRadius="66%"
              outerRadius="92%"
              paddingAngle={3}
              cornerRadius={4}
              stroke="none"
              startAngle={90}
              endAngle={-270}
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-4xl font-bold tracking-tight text-white">{center.big}</p>
          <p className="mt-0.5 text-xs text-white/60">{center.small}</p>
        </div>
      </div>
    </ChartCard>
  )
}

export default TasksStatusDonut
