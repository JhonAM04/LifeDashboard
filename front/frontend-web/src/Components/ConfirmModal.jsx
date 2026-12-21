import Icon from "./Icon"
import Modal from "./Modal"

// Confirmación para acciones destructivas. irreversible agrega el aviso de que no se podrá deshacer.
const ConfirmModal = ({ open, title, message, confirmLabel = "Eliminar", irreversible = false, loading, onConfirm, onClose }) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm leading-relaxed text-white/70">{message}</p>
    {irreversible && (
      <p role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-200">
        <Icon name="alert" className="mt-0.5 h-4.5 w-4.5 shrink-0" />
        Esta acción no se puede deshacer.
      </p>
    )}
    <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancelar
      </button>
      <button
        type="button"
        onClick={onConfirm}
        disabled={loading}
        className="cursor-pointer rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-wait disabled:opacity-70"
      >
        {loading ? "Eliminando..." : confirmLabel}
      </button>
    </div>
  </Modal>
)

export default ConfirmModal
