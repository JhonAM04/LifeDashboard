import { useState } from "react"
import Field from "../Field"
import Modal from "../Modal"

const CategoryForm = ({ onSubmit, onClose }) => {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSubmit(name.trim())
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para reintentar.
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field
        id="category-name"
        name="name"
        label="Nombre"
        icon="tag"
        type="text"
        placeholder="Ej. Transporte, Ocio, Mascotas"
        maxLength={40}
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
        required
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
          disabled={saving || !name.trim()}
          className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Crear categoría"}
        </button>
      </div>
    </form>
  )
}

// onSubmit(name) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const CategoryFormModal = ({ open, onSubmit, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Nueva categoría"
    description="Agrupa tus gastos para entenderlos mejor"
    maxWidth="max-w-md"
  >
    <CategoryForm onSubmit={onSubmit} onClose={onClose} />
  </Modal>
)

export default CategoryFormModal
