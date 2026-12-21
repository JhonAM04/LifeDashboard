import { useState } from "react"
import Field from "../Field"
import Modal from "../Modal"

const BankForm = ({ onSubmit, onClose }) => {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    // El modal se abre desde dentro del formulario del gasto: sin esto el envío subiría hasta ese formulario y lo enviaría también
    e.stopPropagation()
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
        id="bank-name"
        name="name"
        label="Nombre"
        icon="bank"
        type="text"
        placeholder="Ej. BBVA, BCP, Efectivo, Yape"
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
          {saving ? "Guardando..." : "Crear banco"}
        </button>
      </div>
    </form>
  )
}

// Crear un banco (o "Efectivo", o lo que el usuario quiera) con el que gastar o al que recibir. Va en un modal más pequeño
// que se abre sobre el formulario. onSubmit(name) debe devolver una promesa y lanzar si falla (así el modal no se cierra).
const BankFormModal = ({ open, onSubmit, onClose }) => (
  <Modal open={open} onClose={onClose} title="Nuevo banco" description="Para saber con cuál gastas y a cuál te llega el dinero" maxWidth="max-w-md">
    <BankForm onSubmit={onSubmit} onClose={onClose} />
  </Modal>
)

export default BankFormModal
