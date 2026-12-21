import { useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import GlassCard from "../Components/Dashboard/GlassCard"
import Field from "../Components/Field"
import Icon from "../Components/Icon"
import useApi from "../Hooks/UseApi"
import useProfile from "../Hooks/UseProfile"
import { Paths } from "../Routes/Route"
import { FEEDBACK_GENDERS, FEEDBACK_LIMITS, FEEDBACK_SUBJECTS, validateFeedback } from "../Utils/Feedback"

const ghostButton =
  "cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="mt-1.5 text-xs text-rose-200">
      {message}
    </p>
  ) : null

const emptyForm = (profile) => ({
  name: profile?.fullName ?? "",
  age: profile?.age != null ? String(profile.age) : "",
  gender: "",
  subject: "",
  message: "",
})

// Formulario del reporte. El correo de la cuenta viaja con él (el servidor lo toma de la sesión) para poder responder.
const FeedbackForm = ({ profile, onSend }) => {
  const [form, setForm] = useState(() => emptyForm(profile))
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validateFeedback(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      await onSend({
        name: form.name.trim(),
        age: form.age.trim() === "" ? null : Number(form.age),
        gender: form.gender || null,
        subject: form.subject,
        message: form.message.trim(),
      })
    } catch {
      // Quien llama ya avisó del error; el formulario conserva lo escrito.
    } finally {
      setSending(false)
    }
  }

  const length = form.message.length
  const overLimit = length > FEEDBACK_LIMITS.messageMax

  return (
    <GlassCard className="p-5 sm:p-6" delay={60}>
      <h3 className="text-base font-semibold">Cuéntanos qué pasó</h3>
      <p className="mt-0.5 text-sm text-white/55">
        Lo leemos nosotros directamente. Tu edad y género son opcionales y solo nos ayudan a entender a quién le pasa.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <Field
            id="feedback-name"
            name="name"
            label="Nombre"
            icon="user"
            type="text"
            autoComplete="name"
            maxLength={FEEDBACK_LIMITS.nameMax}
            value={form.name}
            onChange={handleChange}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "feedback-name-error" : undefined}
          />
          <FieldError id="feedback-name-error" message={errors.name} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Field
              id="feedback-age"
              name="age"
              label="Edad"
              hint="Opcional"
              icon="calendar"
              type="number"
              inputMode="numeric"
              min={FEEDBACK_LIMITS.ageMin}
              max={FEEDBACK_LIMITS.ageMax}
              value={form.age}
              onChange={handleChange}
              aria-invalid={!!errors.age}
              aria-describedby={errors.age ? "feedback-age-error" : undefined}
            />
            <FieldError id="feedback-age-error" message={errors.age} />
          </div>

          <Field id="feedback-gender" name="gender" label="Género" hint="Opcional" icon="user" as="select" value={form.gender} onChange={handleChange}>
            <option value="" className="text-black">Sin especificar</option>
            {FEEDBACK_GENDERS.map((gender) => (
              <option key={gender.value} value={gender.value} className="text-black">
                {gender.label}
              </option>
            ))}
          </Field>
        </div>

        <div>
          <Field
            id="feedback-subject"
            name="subject"
            label="Asunto"
            icon="tag"
            as="select"
            value={form.subject}
            onChange={handleChange}
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? "feedback-subject-error" : undefined}
          >
            <option value="" disabled className="text-black">
              Elige un asunto
            </option>
            {FEEDBACK_SUBJECTS.map((subject) => (
              <option key={subject.value} value={subject.value} className="text-black">
                {subject.label}
              </option>
            ))}
          </Field>
          <FieldError id="feedback-subject-error" message={errors.subject} />
        </div>

        <div>
          <label htmlFor="feedback-message" className="mb-1.5 block text-sm font-medium text-white/80">
            Detalle
            <span className="ml-1.5 text-xs font-normal text-white/40">Cuéntalo con todo el detalle que puedas</span>
          </label>
          <textarea
            id="feedback-message"
            name="message"
            rows={7}
            value={form.message}
            onChange={handleChange}
            placeholder="Qué estabas haciendo, qué esperabas que pasara y qué pasó en realidad..."
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? "feedback-message-error" : undefined}
            className="w-full resize-y rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/35 outline-none transition focus:border-white/50 focus:bg-white/15 focus:ring-4 focus:ring-violet-400/25"
          />
          <div className="mt-1.5 flex items-start justify-between gap-3">
            <FieldError id="feedback-message-error" message={errors.message} />
            <span className={`ml-auto shrink-0 text-xs ${overLimit ? "text-rose-200" : "text-white/40"}`}>
              {length} / {FEEDBACK_LIMITS.messageMax}
            </span>
          </div>
        </div>

        <p className="flex items-center gap-2 text-xs text-white/50">
          <Icon name="mail" className="h-4 w-4 shrink-0" />
          <span>
            Te responderemos a <strong className="font-medium text-white/70">{profile?.email ?? "el correo de tu cuenta"}</strong>.
          </span>
        </p>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Link to={Paths.Settings} className={`${ghostButton} text-center`}>
            Cancelar
          </Link>
          <button
            type="submit"
            disabled={sending}
            className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending ? "Enviando..." : "Enviar reporte"}
          </button>
        </div>
      </form>
    </GlassCard>
  )
}

const Sent = ({ onAnother }) => (
  <GlassCard className="p-6 text-center sm:p-8" delay={0}>
    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
      <Icon name="check" className="h-7 w-7" />
    </span>
    <h3 className="mt-4 text-xl font-semibold">¡Gracias por avisarnos!</h3>
    <p className="mx-auto mt-1.5 max-w-md text-sm text-white/60">
      Recibimos tu reporte. Lo revisaremos y, si hace falta, te escribiremos al correo de tu cuenta.
    </p>
    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
      <button type="button" onClick={onAnother} className={ghostButton}>
        Enviar otro reporte
      </button>
      <Link
        to={Paths.Settings}
        className="rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-center text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
      >
        Volver a Ajustes
      </Link>
    </div>
  </GlassCard>
)

const FeedbackView = () => {
  const { apiSendFeedback } = useApi()
  const { profile, loading } = useProfile()
  const [sent, setSent] = useState(false)
  // Cambia al enviar otro reporte para que el formulario arranque limpio
  const [round, setRound] = useState(0)

  const handleSend = async (values) => {
    try {
      await apiSendFeedback({ ...values, platform: "web", appVersion: null })
      setSent(true)
    } catch (error) {
      toast.error("No se pudo enviar el reporte", { description: error.message })
      throw error
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <Link
          to={Paths.Settings}
          className="inline-flex items-center gap-1 text-sm text-white/55 transition hover:text-white focus:outline-none focus-visible:underline"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Ajustes
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Reportar problema o mejora</h1>
      </header>

      {loading ? (
        <div className="h-96 animate-pulse rounded-3xl border border-white/10 bg-white/10" aria-busy="true" />
      ) : sent ? (
        <Sent
          onAnother={() => {
            setSent(false)
            setRound((r) => r + 1)
          }}
        />
      ) : (
        <FeedbackForm key={round} profile={profile} onSend={handleSend} />
      )}
    </div>
  )
}

export default FeedbackView
