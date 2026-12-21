import { useState } from "react"
import { todayString } from "../../Utils/Dates"
import GlassCard from "../Dashboard/GlassCard"
import Field from "../Field"

const toForm = (profile) => ({
  fullName: profile.fullName ?? "",
  birthDate: profile.birthDate ?? "",
  country: profile.country ?? "",
  city: profile.city ?? "",
})

// Datos personales editables. onSave({ fullName, birthDate, country, city }) debe devolver una promesa
// y lanzar si falla (el formulario conserva lo escrito). El correo se muestra pero no se puede cambiar.
const ProfileForm = ({ profile, onSave, className, delay }) => {
  const [form, setForm] = useState(() => toForm(profile))
  const [saving, setSaving] = useState(false)

  const original = toForm(profile)
  const dirty = Object.keys(original).some((key) => form[key].trim() !== original[key])
  const canSave = dirty && !saving && form.fullName.trim() !== ""

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        fullName: form.fullName.trim(),
        birthDate: form.birthDate || null,
        country: form.country.trim() || null,
        city: form.city.trim() || null,
      })
    } catch {
      // Quien llama ya avisó del error; el formulario conserva lo escrito.
    } finally {
      setSaving(false)
    }
  }

  return (
    <GlassCard className={`p-5 sm:p-6 ${className ?? ""}`} delay={delay}>
      <h3 className="text-base font-semibold">Datos personales</h3>
      <p className="mt-0.5 text-sm text-white/55">Esta información es solo tuya.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Field
          id="profile-name"
          name="fullName"
          label="Nombre completo"
          icon="user"
          type="text"
          autoComplete="name"
          maxLength={80}
          value={form.fullName}
          onChange={handleChange}
          required
        />

        <Field
          id="profile-email"
          label="Correo electrónico"
          hint="No se puede cambiar"
          icon="mail"
          type="email"
          value={profile.email}
          className="opacity-60"
          disabled
          readOnly
        />

        <Field
          id="profile-birth"
          name="birthDate"
          label="Fecha de nacimiento"
          hint="Opcional"
          icon="calendar"
          type="date"
          max={todayString()}
          value={form.birthDate}
          onChange={handleChange}
          className="scheme-dark"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="profile-country"
            name="country"
            label="País"
            hint="Opcional"
            icon="globe"
            type="text"
            autoComplete="country-name"
            maxLength={60}
            placeholder="Ej. Perú"
            value={form.country}
            onChange={handleChange}
          />
          <Field
            id="profile-city"
            name="city"
            label="Ciudad"
            hint="Opcional"
            icon="pin"
            type="text"
            autoComplete="address-level2"
            maxLength={60}
            placeholder="Ej. Lima"
            value={form.city}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          {dirty && (
            <button
              type="button"
              onClick={() => setForm(toForm(profile))}
              disabled={saving}
              className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Descartar
            </button>
          )}
          <button
            type="submit"
            disabled={!canSave}
            className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </GlassCard>
  )
}

export default ProfileForm
