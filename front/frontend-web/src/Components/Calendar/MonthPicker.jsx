import { useState } from "react"
import { MAX_YEAR, MIN_YEAR, MONTH_SHORT, parseDate } from "../../Utils/Calendar"
import Icon from "../Icon"

const arrow =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"

// Salto rápido a cualquier mes de cualquier año. cursor: { year, month } visible · onPick({ year, month })
const MonthPicker = ({ cursor, today, onPick }) => {
  const [year, setYear] = useState(cursor.year)
  const now = parseDate(today)

  return (
    <div className="mb-4 rounded-2xl border border-white/15 bg-black/20 p-3">
      <div className="flex items-center justify-between pb-3">
        <button type="button" className={arrow} aria-label="Año anterior" disabled={year <= MIN_YEAR} onClick={() => setYear((y) => y - 1)}>
          <Icon name="chevronLeft" className="h-4.5 w-4.5" />
        </button>
        <p className="text-sm font-semibold tabular-nums">{year}</p>
        <button type="button" className={arrow} aria-label="Año siguiente" disabled={year >= MAX_YEAR} onClick={() => setYear((y) => y + 1)}>
          <Icon name="chevronRight" className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {MONTH_SHORT.map((label, month) => {
          const isVisible = year === cursor.year && month === cursor.month
          const isCurrent = year === now.year && month === now.month

          return (
            <button
              key={label}
              type="button"
              onClick={() => onPick({ year, month })}
              aria-pressed={isVisible}
              className={`cursor-pointer rounded-xl border py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                isVisible
                  ? "border-white/60 bg-white/20 text-white"
                  : isCurrent
                    ? "border-violet-300/50 bg-violet-500/15 text-white"
                    : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MonthPicker
