import { formatDate, formatInstant } from "../../Utils/Format"
import { getPriority } from "../../Utils/Tasks"
import Icon from "../Icon"
import TaskCheck from "./TaskCheck"

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"

const StatusCell = ({ task, overdue }) => {
  if (task.isCompleted) {
    return (
      <div>
        <span className={`${pill} border-emerald-300/30 bg-emerald-500/15 text-emerald-200`}>
          <Icon name="check" className="h-3.5 w-3.5" />
          Finalizada
        </span>
        {task.completedAt && <p className="mt-1 text-xs text-white/45">el {formatInstant(task.completedAt)}</p>}
      </div>
    )
  }
  if (overdue) {
    return (
      <span className={`${pill} border-rose-300/30 bg-rose-500/15 text-rose-200`}>
        <Icon name="alert" className="h-3.5 w-3.5" />
        Vencida
      </span>
    )
  }
  return <span className={`${pill} border-white/20 bg-white/5 text-white/70`}>Pendiente</span>
}

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-35"

// tasks: [{ id, title, description, isCompleted, priority, dueDate, completedAt }]
const TasksTable = ({ tasks, today, busyId, onToggle, onEdit, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-4xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="w-12 py-3 pl-1 pr-3 font-medium">
            <span className="sr-only">Completar</span>
          </th>
          <th className="py-3 pr-4 font-medium">Título</th>
          <th className="py-3 pr-4 font-medium">Descripción</th>
          <th className="py-3 pr-4 font-medium">Prioridad</th>
          <th className="py-3 pr-4 font-medium">Vencimiento</th>
          <th className="py-3 pr-4 font-medium">Estado</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((task) => {
          const priority = getPriority(task.priority)
          const overdue = !task.isCompleted && task.dueDate != null && task.dueDate < today
          const done = task.isCompleted

          return (
            <tr key={task.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
              <td className="py-3.5 pl-1 pr-3">
                <TaskCheck
                  checked={done}
                  busy={busyId === task.id}
                  label={`Completar: ${task.title}`}
                  onToggle={(rect) => onToggle(task, rect)}
                />
              </td>
              <td className={`max-w-56 py-3.5 pr-4 font-medium ${done ? "text-white/45 line-through" : "text-white"}`}>
                <span className="block truncate" title={task.title}>
                  {task.title}
                </span>
              </td>
              <td className="max-w-72 py-3.5 pr-4 text-white/60">
                <span className="block truncate" title={task.description}>
                  {task.description || "—"}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4">
                <span className="flex items-center gap-2 text-white/80">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: priority.color }} />
                  {priority.label}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4">
                {task.dueDate ? (
                  <span className={`flex items-center gap-2 ${overdue ? "text-rose-200" : "text-white/80"}`}>
                    <Icon name="calendar" className="h-4 w-4 text-white/45" />
                    {formatDate(task.dueDate)}
                  </span>
                ) : (
                  <span className="text-white/40">Sin fecha</span>
                )}
              </td>
              <td className="py-3.5 pr-4">
                <StatusCell task={task} overdue={overdue} />
              </td>
              <td className="whitespace-nowrap py-3.5 pr-1 text-right">
                <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  disabled={done}
                  aria-label={`Editar: ${task.title}`}
                  title={done ? "Las tareas finalizadas no se pueden editar" : "Editar tarea"}
                  className={`${iconButton} cursor-pointer text-white/60 hover:bg-white/10 hover:text-white`}
                >
                  <Icon name="edit" className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(task)}
                  aria-label={`Eliminar: ${task.title}`}
                  title="Eliminar tarea"
                  className={`${iconButton} cursor-pointer text-white/60 hover:bg-rose-500/20 hover:text-rose-200`}
                >
                  <Icon name="trash" className="h-4.5 w-4.5" />
                </button>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  </div>
)

export default TasksTable
