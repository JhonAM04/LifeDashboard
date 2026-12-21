import { useState } from "react"
import CalendarGrid from "../Components/Calendar/CalendarGrid"
import CalendarLegend from "../Components/Calendar/CalendarLegend"
import DayDetail from "../Components/Calendar/DayDetail"
import MonthPicker from "../Components/Calendar/MonthPicker"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import useCalendar from "../Hooks/UseCalendar"
import { monthTitle, parseDate } from "../Utils/Calendar"

const roundButton =
  "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"

const CalendarView = () => {
  const calendar = useCalendar()
  const [pickerOpen, setPickerOpen] = useState(false)
  const { cursor, today, selected, undatedTasks } = calendar

  const now = parseDate(today)
  const showToday = cursor.year !== now.year || cursor.month !== now.month || selected !== today

  const pickMonth = (target) => {
    calendar.goTo(target)
    setPickerOpen(false)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <p className="text-sm text-white/55">Tus tareas, gastos, ingresos y suscripciones, día por día</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Calendario</h1>
      </header>

      {calendar.error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/30 bg-rose-500/15 px-4 py-3 text-sm text-rose-100">
          <span>No se pudo cargar todo el calendario. {calendar.error}</span>
          <button
            type="button"
            onClick={calendar.reload}
            disabled={calendar.refreshing}
            className="cursor-pointer rounded-lg border border-rose-200/40 px-3 py-1 text-xs font-semibold transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            {calendar.refreshing ? "Reintentando..." : "Reintentar"}
          </button>
        </div>
      )}

      <GlassCard className="p-4 sm:p-6" delay={80}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button type="button" className={roundButton} aria-label="Mes anterior" onClick={calendar.goPrev}>
              <Icon name="chevronLeft" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen((open) => !open)}
              aria-expanded={pickerOpen}
              aria-label="Elegir mes y año"
              className="flex min-w-44 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-lg font-semibold transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {monthTitle(cursor)}
              <Icon name="chevronDown" className={`h-4.5 w-4.5 text-white/60 transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
            </button>
            <button type="button" className={roundButton} aria-label="Mes siguiente" onClick={calendar.goNext}>
              <Icon name="chevronRight" className="h-5 w-5" />
            </button>
          </div>

          {showToday && (
            <button
              type="button"
              onClick={() => {
                calendar.goToday()
                setPickerOpen(false)
              }}
              className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Hoy
            </button>
          )}
        </div>

        {pickerOpen && <MonthPicker cursor={cursor} today={today} onPick={pickMonth} />}

        <CalendarGrid
          grid={calendar.grid}
          eventsByDate={calendar.eventsByDate}
          selected={selected}
          today={today}
          loading={calendar.loading}
          onSelect={calendar.selectDay}
        />

        <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
          <CalendarLegend />
          {undatedTasks > 0 && (
            <p className="text-xs text-white/50">
              {undatedTasks === 1 ? "1 tarea pendiente no tiene" : `${undatedTasks} tareas pendientes no tienen`} fecha de vencimiento y
              no aparece{undatedTasks === 1 ? "" : "n"} aquí.
            </p>
          )}
        </div>
      </GlassCard>

      <DayDetail date={selected} events={calendar.selectedEvents} today={today} />
    </div>
  )
}

export default CalendarView
