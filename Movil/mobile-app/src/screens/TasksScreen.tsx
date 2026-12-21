import { useCallback, useEffect, useMemo, useState } from "react"
import { RefreshControl, StyleSheet, View } from "react-native"
import Button from "../components/Button"
import ConfirmSheet from "../components/ConfirmSheet"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Screen from "../components/Screen"
import Skeleton from "../components/Skeleton"
import TaskCard from "../components/tasks/TaskCard"
import TaskFormSheet, { TaskValues } from "../components/tasks/TaskFormSheet"
import useApi from "../Hooks/UseApi"
import { notify } from "../Platform/notify"
import useLast from "../state/useLast"
import { launchFireworks } from "../Platform/fireworks"
import { todayString } from "../Utils/Dates"
import { colors, fontSize } from "../theme"
import type { Task } from "../types/api"
import Text from "../components/AppText"

// Pendientes primero (la más próxima arriba, sin fecha al final) y luego las finalizadas, la más reciente primero.
const sortTasks = (tasks: Task[]) =>
  [...tasks].sort((a, b) => {
    if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1
    if (a.isCompleted) return (b.completedAt ?? "").localeCompare(a.completedAt ?? "")
    if (a.dueDate !== b.dueDate) return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")
    return b.createdAt.localeCompare(a.createdAt)
  })

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

const TasksScreen = () => {
  const { apiGetTasks, apiCreateTask, apiUpdateTask, apiDeleteTask } = useApi()

  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<{ open: boolean; task: Task | null }>({ open: false, task: null })
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<Task | null>(null)
  const [deleting, setDeleting] = useState(false)
  const shownDelete = useLast(toDelete)

  useEffect(() => {
    let cancelled = false

    apiGetTasks()
      .then((data: Task[]) => !cancelled && setTasks(data))
      .catch((error: unknown) => {
        if (!cancelled) notify.error("No se pudieron cargar las tareas", { description: messageOf(error) })
      })
      .finally(() => !cancelled && setLoading(false))

    return () => {
      cancelled = true
    }
  }, [apiGetTasks])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      setTasks(await apiGetTasks())
    } catch (error) {
      notify.error("No se pudieron cargar las tareas", { description: messageOf(error) })
    } finally {
      setRefreshing(false)
    }
  }, [apiGetTasks])

  const sorted = useMemo(() => sortTasks(tasks), [tasks])
  const completedCount = tasks.filter((t) => t.isCompleted).length
  const pendingCount = tasks.length - completedCount

  const replaceTask = (updated: Task) => setTasks((list) => list.map((t) => (t.id === updated.id ? updated : t)))

  const closeModal = () => {
    if (!saving) setModal((m) => ({ ...m, open: false }))
  }

  const handleSubmit = async (values: TaskValues) => {
    setSaving(true)
    try {
      if (modal.task) {
        replaceTask(await apiUpdateTask(modal.task.id, { ...values, isCompleted: false }))
        notify.success("Tarea actualizada")
      } else {
        const created: Task = await apiCreateTask(values)
        setTasks((list) => [created, ...list])
        notify.success("Tarea creada")
      }
      setModal({ open: false, task: null })
    } catch (error) {
      notify.error("No se pudo guardar la tarea", { description: messageOf(error) })
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (task: Task, point: { x: number; y: number }) => {
    setBusyId(task.id)
    try {
      replaceTask(await apiUpdateTask(task.id, { ...task, isCompleted: true }))
      launchFireworks(point.x, point.y)
      notify.success("¡Tarea completada!", { description: task.title })
    } catch (error) {
      notify.error("No se pudo completar la tarea", { description: messageOf(error) })
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await apiDeleteTask(toDelete.id)
      setTasks((list) => list.filter((t) => t.id !== toDelete.id))
      notify.success("Tarea eliminada")
      setToDelete(null)
    } catch (error) {
      notify.error("No se pudo eliminar la tarea", { description: messageOf(error) })
    } finally {
      setDeleting(false)
    }
  }

  const today = todayString()

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.text} />}>
      <View>
        <Text style={styles.eyebrow}>{loading ? "Cargando..." : `${pendingCount} pendientes · ${completedCount} completadas`}</Text>
        <Text style={styles.title}>Tareas</Text>
      </View>

      <Button title="Nueva tarea" icon="plus" onPress={() => setModal({ open: true, task: null })} />

      {loading ? (
        [0, 1, 2, 3].map((i) => <Skeleton key={i} height={104} />)
      ) : tasks.length === 0 ? (
        <GlassCard padding={28}>
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Icon name="tasks" size={28} color={colors.textSecondary} />
            </View>
            <Text style={styles.emptyTitle}>Aún no tienes tareas</Text>
            <Text style={styles.emptyText}>Crea la primera para empezar a organizarte.</Text>
          </View>
        </GlassCard>
      ) : (
        sorted.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            today={today}
            busy={busyId === task.id}
            onToggle={handleToggle}
            onEdit={(t) => setModal({ open: true, task: t })}
            onDelete={setToDelete}
          />
        ))
      )}

      <TaskFormSheet open={modal.open} task={modal.task} saving={saving} onSubmit={handleSubmit} onClose={closeModal} />

      <ConfirmSheet
        open={toDelete != null}
        title="Eliminar tarea"
        message={shownDelete ? `¿Seguro que quieres eliminar "${shownDelete.title}"? Esta acción no se puede deshacer.` : ""}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => !deleting && setToDelete(null)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  empty: { alignItems: "center" },
  emptyIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  emptyTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700", marginTop: 14 },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4, textAlign: "center" },
})

export default TasksScreen
