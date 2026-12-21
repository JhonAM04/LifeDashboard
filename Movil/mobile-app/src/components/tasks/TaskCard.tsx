import { Pressable, StyleSheet, View } from "react-native"
import { formatDate, formatInstant } from "../../Utils/Format"
import { getPriority } from "../../Utils/Tasks"
import { colors, fontSize } from "../../theme"
import type { Task } from "../../types/api"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import TaskCheck from "./TaskCheck"
import Text from "../AppText"

type Props = {
  task: Task
  today: string
  busy: boolean
  onToggle: (task: Task, point: { x: number; y: number }) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

const Pill = ({ kind, children }: { kind: "done" | "overdue" | "pending"; children: string }) => (
  <View style={[styles.pill, pillStyles[kind].box]}>
    {kind === "done" && <Icon name="check" size={12} color={pillStyles.done.color} />}
    {kind === "overdue" && <Icon name="alert" size={12} color={pillStyles.overdue.color} />}
    <Text style={[styles.pillText, { color: pillStyles[kind].color }]}>{children}</Text>
  </View>
)

// Una tarea como tarjeta: la casilla, el título y la descripción arriba, y debajo prioridad, vencimiento y estado.
const TaskCard = ({ task, today, busy, onToggle, onEdit, onDelete }: Props) => {
  const priority = getPriority(task.priority)
  const done = task.isCompleted
  const overdue = !done && task.dueDate != null && task.dueDate < today

  return (
    <GlassCard padding={16} intensity={30}>
      <View style={styles.row}>
        <TaskCheck checked={done} busy={busy} label={`Completar: ${task.title}`} onToggle={(point) => onToggle(task, point)} />

        <View style={styles.main}>
          <Text style={[styles.title, done && styles.titleDone]} numberOfLines={2}>
            {task.title}
          </Text>
          {!!task.description && (
            <Text style={styles.description} numberOfLines={2}>
              {task.description}
            </Text>
          )}
        </View>

        <View style={styles.actions}>
          {!done && (
            <Pressable onPress={() => onEdit(task)} hitSlop={6} accessibilityLabel={`Editar: ${task.title}`} style={styles.iconButton}>
              <Icon name="edit" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
          <Pressable onPress={() => onDelete(task)} hitSlop={6} accessibilityLabel={`Eliminar: ${task.title}`} style={styles.iconButton}>
            <Icon name="trash" size={18} color={colors.roseSoft} />
          </Pressable>
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.metaItem}>
          <View style={[styles.dot, { backgroundColor: priority.color }]} />
          <Text style={styles.metaText}>{priority.label}</Text>
        </View>

        <View style={styles.metaItem}>
          <Icon name="calendar" size={14} color={overdue ? colors.roseSoft : colors.textMuted} />
          <Text style={[styles.metaText, overdue && styles.metaOverdue, !task.dueDate && styles.metaFaint]}>
            {task.dueDate ? formatDate(task.dueDate) : "Sin fecha"}
          </Text>
        </View>

        {done ? <Pill kind="done">Finalizada</Pill> : overdue ? <Pill kind="overdue">Vencida</Pill> : <Pill kind="pending">Pendiente</Pill>}
      </View>

      {done && !!task.completedAt && <Text style={styles.completedAt}>{`Finalizada el ${formatInstant(task.completedAt)}`}</Text>}
    </GlassCard>
  )
}

const pillStyles = {
  done: { box: { borderColor: "rgba(110,231,183,0.3)", backgroundColor: "rgba(16,185,129,0.15)" }, color: "#a7f3d0" },
  overdue: { box: { borderColor: "rgba(253,164,175,0.3)", backgroundColor: "rgba(244,63,94,0.15)" }, color: "#fecdd3" },
  pending: { box: { borderColor: "rgba(255,255,255,0.2)", backgroundColor: "rgba(255,255,255,0.05)" }, color: "rgba(255,255,255,0.7)" },
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  main: { flex: 1, gap: 3, paddingTop: 2 },
  title: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", lineHeight: 21 },
  titleDone: { color: colors.textFaint, textDecorationLine: "line-through" },
  description: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 18 },
  actions: { flexDirection: "row", gap: 4, marginRight: -4 },
  iconButton: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 8, marginTop: 12, paddingLeft: 40 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  metaText: { color: "rgba(255,255,255,0.8)", fontSize: fontSize.sm },
  metaOverdue: { color: colors.roseSoft },
  metaFaint: { color: colors.textFaint },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 2 },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  completedAt: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 8, paddingLeft: 40 },
})

export default TaskCard
