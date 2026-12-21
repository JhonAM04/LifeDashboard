import { useState } from "react"
import Field from "../Field"
import Modal from "../Modal"
import { DEFAULT_PRIORITY, PRIORITIES } from "../../Utils/Tasks"

const EMPTY = { title: "", description: "", priority: DEFAULT_PRIORITY, dueDate: "" }

const TaskForm = ({ task, saving, onSubmit, onClose }) => {
  const [form, setForm] = useState(
    task
      ? { title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate ?? "" }
      : EMPTY,
  )

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ ...form, title: form.title.trim(), description: form.description.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field
        id="task-title"
        name="title"
        label="Título"
        icon="tasks"
        type="text"
        placeholder="¿Qué necesitas hacer?"
        maxLength={120}
        value={form.title}
        onChange={handleChange}
        autoFocus
        required
      />

      <div>
        <label htmlFor="task-description" className="mb-1.5 block text-sm font-medium text-white/80">
          Descripción
          <span className="ml-1.5 text-xs font-normal text-white/40">Opcional</span>
        </label>
        <textarea
          id="task-description"
          name="description"
          rows={3}
          maxLength={500}
          placeholder="Agrega detalles de la tarea"
          value={form.description}
          onChange={handleChange}
          className="w-full resize-none rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/35 outline-none transition focus:border-white/50 focus:bg-white/15 focus:ring-4 focus:ring-violet-400/25"
        />
      </div>

      <div>
        <p id="task-priority-label" className="mb-1.5 text-sm font-medium text-white/80">
          Prioridad
        </p>
        <div role="radiogroup" aria-labelledby="task-priority-label" className="grid grid-cols-3 gap-2">
          {PRIORITIES.map((p) => {
            const selected = form.priority === p.value
            return (
              <button
                key={p.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setForm((prev) => ({ ...prev, priority: p.value }))}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition ${
                  selected
                    ? "border-white/50 bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                    : "border-white/15 bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />
                {p.label}
              </button>
            )
          })}
        </div>
      </div>

      <Field
        id="task-due-date"
        name="dueDate"
        label="Fecha de vencimiento"
        hint="Opcional"
        icon="calendar"
        type="date"
        value={form.dueDate}
        onChange={handleChange}
        className="scheme-dark"
      />

      <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving || !form.title.trim()}
          className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Guardando..." : task ? "Guardar cambios" : "Crear tarea"}
        </button>
      </div>
    </form>
  )
}

// Un mismo modal para crear (task = null) y editar. El formulario se monta al abrir,
// así siempre arranca con los datos de la tarea elegida.
const TaskFormModal = ({ open, task, saving, onSubmit, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={task ? "Editar tarea" : "Nueva tarea"}
    description={task ? "Modifica los datos de la tarea" : "Registra algo que quieras hacer"}
  >
    <TaskForm task={task} saving={saving} onSubmit={onSubmit} onClose={onClose} />
  </Modal>
)

export default TaskFormModal
