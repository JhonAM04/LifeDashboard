import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import ConfirmModal from "../Components/ConfirmModal"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import TaskFormModal from "../Components/Tasks/TaskFormModal"
import TasksTable from "../Components/Tasks/TasksTable"
import useApi from "../Hooks/UseApi"
import { launchFireworks } from "../Platform/fireworks"
import { todayString } from "../Utils/Dates"

// Pendientes primero (la más próxima arriba, sin fecha al final) y luego las finalizadas, la más reciente primero.
const sortTasks = (tasks) =>
  [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1
    if (a.isCompleted) return (b.completedAt ?? "").localeCompare(a.completedAt ?? "")
    if (a.dueDate !== b.dueDate) return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")
    return b.createdAt.localeCompare(a.createdAt)
  })

const TasksView = () => {
  const { apiGetTasks, apiCreateTask, apiUpdateTask, apiDeleteTask } = useApi()

  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, task: null })
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    apiGetTasks()
      .then((data) => !cancelled && setTasks(data))
      .catch((error) => {
        if (!cancelled) toast.error("No se pudieron cargar las tareas", { description: error.message })
      })
      .finally(() => !cancelled && setLoading(false))

    return () => {
      cancelled = true
    }
  }, [apiGetTasks])

  const sorted = useMemo(() => sortTasks(tasks), [tasks])
  const completedCount = tasks.filter((t) => t.isCompleted).length
  const pendingCount = tasks.length - completedCount

  const replaceTask = (updated) => setTasks((list) => list.map((t) => (t.id === updated.id ? updated : t)))

  const closeModal = () => {
    if (!saving) setModal((m) => ({ ...m, open: false }))
  }

  const handleSubmit = async (values) => {
    setSaving(true)
    try {
      if (modal.task) {
        replaceTask(await apiUpdateTask(modal.task.id, { ...values, isCompleted: false }))
        toast.success("Tarea actualizada")
      } else {
        const created = await apiCreateTask(values)
        setTasks((list) => [created, ...list])
        toast.success("Tarea creada")
      }
      setModal({ open: false, task: null })
    } catch (error) {
      toast.error("No se pudo guardar la tarea", { description: error.message })
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (task, rect) => {
    setBusyId(task.id)
    try {
      replaceTask(await apiUpdateTask(task.id, { ...task, isCompleted: true }))
      launchFireworks(rect.left + rect.width / 2, rect.top + rect.height / 2)
      toast.success("¡Tarea completada!", { description: task.title })
    } catch (error) {
      toast.error("No se pudo completar la tarea", { description: error.message })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await apiDeleteTask(toDelete.id)
      setTasks((list) => list.filter((t) => t.id !== toDelete.id))
      toast.success("Tarea eliminada")
      setToDelete(null)
    } catch (error) {
      toast.error("No se pudo eliminar la tarea", { description: error.message })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <p className="text-sm text-white/55">
          {loading ? "Cargando..." : `${pendingCount} pendientes · ${completedCount} completadas`}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Tareas</h1>
      </header>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setModal({ open: true, task: null })}
          className="flex cursor-pointer items-center gap-2 rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:scale-[0.99]"
        >
          <Icon name="plus" className="h-4.5 w-4.5" />
          Nueva tarea
        </button>
      </div>

      <GlassCard className="p-5 sm:p-6" delay={80}>
        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-white/10" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white/70">
              <Icon name="tasks" className="h-7 w-7" />
            </span>
            <p className="mt-4 text-base font-semibold">Aún no tienes tareas</p>
            <p className="mt-1 text-sm text-white/55">Crea la primera para empezar a organizarte.</p>
          </div>
        ) : (
          <TasksTable
            tasks={sorted}
            today={todayString()}
            busyId={busyId}
            onToggle={handleToggle}
            onEdit={(task) => setModal({ open: true, task })}
            onDelete={setToDelete}
          />
        )}
      </GlassCard>

      <TaskFormModal
        open={modal.open}
        task={modal.task}
        saving={saving}
        onSubmit={handleSubmit}
        onClose={closeModal}
      />

      <ConfirmModal
        open={toDelete != null}
        title="Eliminar tarea"
        message={toDelete ? `¿Seguro que quieres eliminar "${toDelete.title}"? Esta acción no se puede deshacer.` : ""}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => !deleting && setToDelete(null)}
      />
    </div>
  )
}

export default TasksView
