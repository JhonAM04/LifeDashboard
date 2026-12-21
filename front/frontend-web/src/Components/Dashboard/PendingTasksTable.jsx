import { Link } from "react-router-dom"
import { Paths } from "../../Routes/Route"
import { formatDate } from "../../Utils/Format"
import Icon from "../Icon"
import GlassCard from "./GlassCard"

// Pendientes de más cerca a más lejos; las que no tienen fecha van al final.
const byDueDate = (a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")

// Lista de tareas pendientes. tasks: [{ id, title, description, dueDate: "YYYY-MM-DD" | null }]
// Las que ya pasaron su fecha (respecto a `today`) se marcan como vencidas. Muestra las `limit` más próximas.
const PendingTasksTable = ({ tasks, today = new Date().toISOString().slice(0, 10), limit = 8, className, delay }) => {
  const sorted = [...tasks].sort(byDueDate).map((t) => ({ ...t, overdue: t.dueDate != null && t.dueDate < today }))
  const rows = sorted.slice(0, limit)
  const overdueCount = sorted.filter((t) => t.overdue).length
  const hidden = sorted.length - rows.length

  return (
    <GlassCard className={`p-5 sm:p-6 ${className ?? ""}`} delay={delay}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">Tareas pendientes</h3>
          <p className="mt-0.5 text-sm text-white/55">
            {sorted.length === 0
              ? "Todo al día"
              : `${sorted.length} por hacer${overdueCount > 0 ? ` · ${overdueCount} ${overdueCount === 1 ? "vencida" : "vencidas"}` : ""}`}
          </p>
        </div>
        <Link
          to={Paths.Tasks}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-white/65 transition hover:bg-white/10 hover:text-white"
        >
          Ir a tareas
          <Icon name="chevronRight" className="h-4 w-4" />
        </Link>
      </header>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-emerald-300">
            <Icon name="check" className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm text-white/55">No tienes tareas pendientes.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-xl text-sm">
              <thead>
                <tr className="border-b border-white/15 text-left text-xs text-white/55">
                  <th className="py-2.5 pr-4 font-medium">Tarea</th>
                  <th className="py-2.5 pr-4 font-medium">Descripción</th>
                  <th className="py-2.5 font-medium">Fecha</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task) => (
                  <tr key={task.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
                    <td className="max-w-56 py-3 pr-4 font-medium text-white">
                      <span className="block truncate" title={task.title}>
                        {task.title}
                      </span>
                    </td>
                    <td className="max-w-md py-3 pr-4 text-white/60">
                      <span className="block truncate" title={task.description}>
                        {task.description || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3">
                      {task.dueDate ? (
                        <span className="flex items-center gap-2 text-white/80">
                          <Icon name="calendar" className="h-4 w-4 text-white/45" />
                          {formatDate(task.dueDate)}
                          {task.overdue && (
                            <span className="flex items-center gap-1 rounded-full border border-rose-300/30 bg-rose-500/15 px-2 py-0.5 text-xs text-rose-200">
                              <Icon name="alert" className="h-3 w-3" />
                              Vencida
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-white/40">Sin fecha</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hidden > 0 && (
            <p className="mt-3 text-center text-xs text-white/45">
              y {hidden} {hidden === 1 ? "tarea más" : "tareas más"} en{" "}
              <Link to={Paths.Tasks} className="underline-offset-4 hover:text-white hover:underline">
                Tareas
              </Link>
            </p>
          )}
        </>
      )}
    </GlassCard>
  )
}

export default PendingTasksTable
