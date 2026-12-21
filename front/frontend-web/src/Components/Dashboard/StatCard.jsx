import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts"
import { formatDelta } from "../../Utils/Format"
import Icon from "../Icon"
import { INK } from "./chartTheme"
import GlassCard from "./GlassCard"
import { endDot } from "./endDot"

// Indicador: valor, variación vs. un periodo con nombre y sparkline de 12 puntos
// (historial en gris, periodo actual con el color de la métrica).
const StatCard = ({ label, value, delta, deltaLabel, upIsGood = true, trend, color, icon, delay = 0 }) => {
  const data = trend.map((v, i) => ({ i, v }))
  const isGood = delta != null && delta >= 0 === upIsGood

  return (
    <GlassCard className="p-5" delay={delay}>
      <div className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: `${color}55` }}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-white/70">{label}</p>
      </div>

      <p className="mt-4 whitespace-nowrap text-3xl font-bold tracking-tight text-white">{value}</p>

      <div className="mt-1 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {delta != null && (
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs">
              <span className={`flex items-center gap-0.5 font-semibold ${isGood ? "text-emerald-300" : "text-rose-300"}`}>
                <Icon name={delta >= 0 ? "arrowUp" : "arrowDown"} className="h-3.5 w-3.5" />
                {formatDelta(delta)}
              </span>
              <span className="text-white/50">{deltaLabel}</span>
            </p>
          )}
        </div>

        <div className="h-12 w-24 shrink-0" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 2 }}>
              <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
              <Line
                dataKey="v"
                type="monotone"
                stroke={INK.muted}
                strokeWidth={2}
                strokeLinecap="round"
                dot={endDot(data.length - 1, color)}
                activeDot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </GlassCard>
  )
}

export default StatCard
