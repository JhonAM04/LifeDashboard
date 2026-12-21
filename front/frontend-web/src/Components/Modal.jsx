import { useEffect, useId } from "react"
import { createPortal } from "react-dom"
import Icon from "./Icon"

// Modales abiertos, del más antiguo al más reciente: Escape cierra solo el último.
const openStack = []

// Modal de vidrio. Va en un portal para no heredar transformaciones de la página.
// Se cierra con Escape o haciendo clic en el fondo.
const Modal = ({ open, title, description, onClose, maxWidth = "max-w-lg", children }) => {
  const id = useId()

  useEffect(() => {
    if (!open) return

    const handleKey = (e) => {
      if (e.key === "Escape" && openStack.at(-1) === id) onClose()
    }
    const previousOverflow = document.body.style.overflow

    openStack.push(id)
    document.addEventListener("keydown", handleKey)
    document.body.style.overflow = "hidden"
    return () => {
      openStack.splice(openStack.indexOf(id), 1)
      document.removeEventListener("keydown", handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose, id])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade bg-slate-950/60 backdrop-blur-sm" onMouseDown={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-full w-full ${maxWidth} animate-rise overflow-y-auto rounded-3xl border border-white/25 bg-white/10 p-6 text-white shadow-[0_30px_80px_-10px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-2xl backdrop-saturate-150 motion-reduce:animate-none sm:p-8`}
      >
        <div className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/20 via-white/5 to-transparent" />

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">{title}</h2>
              {description && <p className="mt-1 text-sm text-white/60">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              <Icon name="x" className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default Modal
