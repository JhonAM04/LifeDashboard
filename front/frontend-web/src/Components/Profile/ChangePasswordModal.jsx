import { useState } from "react"
import { PASSWORD_MAX, PASSWORD_MIN, PASSWORD_RULE_TEXT, isValidPassword } from "../../Utils/Password"
import Icon from "../Icon"
import Modal from "../Modal"
import PasswordField from "../PasswordField"

const secondaryButton =
  "cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
const primaryButton =
  "cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"

const PasswordForm = ({ onVerify, onSubmit, onClose }) => {
  const [step, setStep] = useState(1)
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [repeat, setRepeat] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const mismatch = repeat.length > 0 && next !== repeat
  const sameAsCurrent = next.length > 0 && next === current
  const newInvalid = next.length > 0 && !isValidPassword(next)
  const canChange = !busy && isValidPassword(next) && repeat !== "" && !mismatch && !sameAsCurrent

  const handleVerify = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await onVerify(current)
      setStep(2)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleChange = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await onSubmit({ currentPassword: current, newPassword: next })
      onClose()
    } catch {
      // Quien llama ya avisó del error; el modal queda abierto para reintentar.
    } finally {
      setBusy(false)
    }
  }

  const steps = (
    <div className="mb-5 flex items-center gap-3 text-xs text-white/55">
      <span>Paso {step} de 2</span>
      <span className="flex gap-1.5" aria-hidden="true">
        {[1, 2].map((n) => (
          <span key={n} className={`h-1.5 w-8 rounded-full transition-colors ${n <= step ? "bg-violet-400" : "bg-white/15"}`} />
        ))}
      </span>
    </div>
  )

  if (step === 1) {
    return (
      <form onSubmit={handleVerify}>
        {steps}
        <PasswordField
          id="current-password"
          name="currentPassword"
          label="Contraseña actual"
          autoComplete="current-password"
          placeholder="Escribe tu contraseña actual"
          value={current}
          onChange={(e) => {
            setCurrent(e.target.value)
            setError("")
          }}
          autoFocus
          required
        />
        {error && (
          <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-rose-200">
            <Icon name="alert" className="h-3.5 w-3.5" />
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className={secondaryButton}>
            Cancelar
          </button>
          <button type="submit" disabled={busy || current === ""} className={primaryButton}>
            {busy ? "Verificando..." : "Continuar"}
          </button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleChange}>
      {steps}
      <p className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
        <Icon name="check" className="h-4 w-4" />
        Contraseña actual verificada
      </p>

      <div className="space-y-4">
        <PasswordField
          id="new-password"
          name="newPassword"
          label="Nueva contraseña"
          autoComplete="new-password"
          placeholder="Escribe la nueva contraseña"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          autoFocus
          required
        />
        {newInvalid && (
          <p role="alert" className="-mt-2 flex items-center gap-1.5 text-xs text-rose-200">
            <Icon name="alert" className="h-3.5 w-3.5" />
            {PASSWORD_RULE_TEXT}
          </p>
        )}
        {sameAsCurrent && (
          <p role="alert" className="-mt-2 flex items-center gap-1.5 text-xs text-rose-200">
            <Icon name="alert" className="h-3.5 w-3.5" />
            La nueva contraseña debe ser distinta de la actual
          </p>
        )}

        <PasswordField
          id="repeat-password"
          name="repeatPassword"
          label="Repite la nueva contraseña"
          autoComplete="new-password"
          placeholder="Vuelve a escribirla"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          maxLength={PASSWORD_MAX}
          required
        />
        {mismatch && (
          <p role="alert" className="-mt-2 flex items-center gap-1.5 text-xs text-rose-200">
            <Icon name="alert" className="h-3.5 w-3.5" />
            Las contraseñas no coinciden
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={busy} className={secondaryButton}>
          Cancelar
        </button>
        <button type="submit" disabled={!canChange} className={primaryButton}>
          {busy ? "Guardando..." : "Cambiar contraseña"}
        </button>
      </div>
    </form>
  )
}

// Cambio de contraseña en dos pasos: primero se comprueba la actual y solo entonces aparece la nueva (con su repetición).
// onVerify(actual) debe devolver una promesa y lanzar si es incorrecta (el mensaje se muestra bajo el campo).
// onSubmit({ currentPassword, newPassword }) debe devolver una promesa y lanzar si falla.
const ChangePasswordModal = ({ open, onVerify, onSubmit, onClose }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Cambiar contraseña"
    description="Por seguridad, confirma primero tu contraseña actual"
    maxWidth="max-w-md"
  >
    <PasswordForm onVerify={onVerify} onSubmit={onSubmit} onClose={onClose} />
  </Modal>
)

export default ChangePasswordModal
