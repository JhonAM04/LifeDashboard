import { KINDS, WEEKDAYS_SHORT, dayMarks, describeEvents, longDate } from "../../Utils/Calendar"

// Cuadrícula del mes. Las celdas llevan un fondo oscuro (el de la paleta validada) para que las rayitas se lean sobre cualquier
// zona del fondo animado. Cada día muestra una rayita por tipo de movimiento (en orden fijo) y es un botón que selecciona el día.
// grid: [{ date, day, inMonth }] · eventsByDate: { "YYYY-MM-DD": [evento] }
const CalendarGrid = ({ grid, eventsByDate, selected, today, loading, onSelect }) => (
  <div>
    <div className="grid grid-cols-7 gap-1 pb-2 text-center text-xs font-medium text-white/50 sm:gap-2">
      {WEEKDAYS_SHORT.map((name) => (
        <span key={name}>
          <span className="sm:hidden">{name[0]}</span>
          <span className="hidden sm:inline">{name}</span>
        </span>
      ))}
    </div>

    <div className={`grid grid-cols-7 gap-1 sm:gap-2 ${loading ? "animate-pulse" : ""}`} aria-busy={loading}>
      {grid.map((cell) => {
        const events = eventsByDate[cell.date] ?? []
        const isSelected = cell.date === selected
        const isToday = cell.date === today

        return (
          <button
            key={cell.date}
            type="button"
            onClick={() => onSelect(cell.date)}
            aria-pressed={isSelected}
            aria-label={`${longDate(cell.date)}: ${describeEvents(events)}`}
            className={`flex h-16 cursor-pointer flex-col rounded-xl border p-1 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:h-24 sm:p-2 ${
              isSelected ? "border-white/70 bg-[#2b2257]" : "border-white/10 bg-[#1c1636]/80 hover:bg-[#241c47]"
            } ${cell.inMonth ? "" : "opacity-45"}`}
          >
            <span
              className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold sm:text-sm ${
                isToday ? "bg-violet-500 text-white" : "text-white/85"
              }`}
            >
              {cell.day}
            </span>
            <span className="mt-auto flex flex-col gap-0.5 sm:gap-1">
              {dayMarks(events).map(({ kind, muted }) => (
                <span
                  key={kind}
                  className={`block h-0.75 w-full max-w-14 rounded-full sm:h-1 ${muted ? "opacity-40" : ""}`}
                  style={{ backgroundColor: KINDS[kind].color }}
                />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  </div>
)

export default CalendarGrid
