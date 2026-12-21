import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { DEFAULT_PRIORITY, PRIORITIES } from "../../Utils/Tasks"
import { colors, fontSize, radius } from "../../theme"
import type { Task } from "../../types/api"
import Button from "../Button"
import DateField from "../DateField"
import Field from "../Field"
import Sheet from "../Sheet"
import Text from "../AppText"

export type TaskValues = { title: string; description: string; priority: number; dueDate: string }

type Props = {
  open: boolean
  task: Task | null
  saving: boolean
  onSubmit: (values: TaskValues) => void
  onClose: () => void
}

const EMPTY: TaskValues = { title: "", description: "", priority: DEFAULT_PRIORITY, dueDate: "" }

const TaskForm = ({ task, saving, onSubmit, onClose }: Omit<Props, "open">) => {
  const [form, setForm] = useState<TaskValues>(
    task ? { title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate ?? "" } : EMPTY,
  )

  const set = <K extends keyof TaskValues>(key: K, value: TaskValues[K]) => setForm((prev) => ({ ...prev, [key]: value }))
  const canSubmit = !saving && form.title.trim().length > 0

  return (
    <>
      <Field
        label="Título"
        icon="tasks"
        placeholder="¿Qué necesitas hacer?"
        maxLength={120}
        value={form.title}
        onChangeText={(v) => set("title", v)}
        returnKeyType="next"
      />

      <Field
        label="Descripción"
        hint="Opcional"
        placeholder="Agrega detalles de la tarea"
        maxLength={500}
        multiline
        value={form.description}
        onChangeText={(v) => set("description", v)}
      />

      <View style={styles.group}>
        <Text style={styles.label}>Prioridad</Text>
        <View style={styles.priorities} accessibilityRole="radiogroup">
          {PRIORITIES.map((p) => {
            const selected = form.priority === p.value
            return (
              <Pressable
                key={p.value}
                onPress={() => set("priority", p.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[styles.priority, selected && styles.prioritySelected]}
              >
                <View style={[styles.dot, { backgroundColor: p.color }]} />
                <Text style={[styles.priorityText, selected && styles.priorityTextSelected]}>{p.label}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <DateField label="Fecha de vencimiento" hint="Opcional" value={form.dueDate} onChange={(v) => set("dueDate", v)} placeholder="Sin fecha" clearable />

      <View style={styles.actions}>
        <Button title="Cancelar" variant="ghost" onPress={onClose} disabled={saving} style={styles.action} />
        <Button
          title={saving ? "Guardando..." : task ? "Guardar cambios" : "Crear tarea"}
          onPress={() => onSubmit({ ...form, title: form.title.trim(), description: form.description.trim() })}
          disabled={!canSubmit}
          style={styles.action}
        />
      </View>
    </>
  )
}

// Un mismo formulario para crear (task = null) y editar. Se monta al abrir la hoja, así siempre arranca con los datos de la tarea elegida.
const TaskFormSheet = ({ open, task, saving, onSubmit, onClose }: Props) => (
  <Sheet
    open={open}
    onClose={onClose}
    title={task ? "Editar tarea" : "Nueva tarea"}
    description={task ? "Modifica los datos de la tarea" : "Registra algo que quieras hacer"}
  >
    <TaskForm task={task} saving={saving} onSubmit={onSubmit} onClose={onClose} />
  </Sheet>
)

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  priorities: { flexDirection: "row", gap: 8 },
  priority: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  prioritySelected: { borderColor: "rgba(255,255,255,0.5)", backgroundColor: "rgba(255,255,255,0.2)" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: "600" },
  priorityTextSelected: { color: colors.text },
  actions: { flexDirection: "row", gap: 12, paddingTop: 4 },
  action: { flex: 1 },
})

export default TaskFormSheet
