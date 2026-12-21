import { useRef } from "react"
import { formatInstant } from "../../Utils/Format"
import Avatar from "../Avatar"
import GlassCard from "../Dashboard/GlassCard"
import Icon from "../Icon"

const ACCEPT = "image/png,image/jpeg,image/webp"

// Foto de perfil con selector de archivo, más un resumen de la cuenta.
// onPick(file) se llama al elegir una imagen; uploading bloquea el selector mientras se sube.
const AvatarPicker = ({ profile, uploading, onPick, className, delay }) => {
  const inputRef = useRef(null)

  const handleChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = "" // permite volver a elegir el mismo archivo
    if (file) onPick(file)
  }

  const place = [profile.city, profile.country].filter(Boolean).join(", ")

  return (
    <GlassCard className={`p-6 text-center sm:p-8 ${className ?? ""}`} delay={delay}>
      <div className="relative mx-auto h-36 w-36">
        <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white/10 text-white/55 ring-4 ring-white/20">
          <Avatar url={profile.avatarUrl} name={profile.fullName} iconClassName="h-16 w-16" />
        </div>

        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/55 text-xs font-medium text-white">
            Subiendo...
          </div>
        )}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          aria-label="Cambiar foto de perfil"
          title="Cambiar foto de perfil"
          className="absolute bottom-0 right-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 text-white shadow-lg shadow-violet-900/50 ring-4 ring-slate-950/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-white/60 disabled:cursor-wait disabled:opacity-70"
        >
          <Icon name="camera" className="h-5 w-5" />
        </button>
        <input ref={inputRef} type="file" accept={ACCEPT} onChange={handleChange} className="hidden" tabIndex={-1} />
      </div>

      <p className="mt-2 text-xs text-white/40">JPG, PNG o WEBP · se recorta en cuadrado</p>

      <h2 className="mt-5 truncate text-xl font-semibold" title={profile.fullName}>
        {profile.fullName || "Sin nombre"}
      </h2>
      <p className="mt-0.5 truncate text-sm text-white/55" title={profile.email}>
        {profile.email}
      </p>

      <ul className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-white/70">
        {profile.age != null && (
          <li className="rounded-full border border-white/20 bg-white/5 px-3 py-1">{profile.age} años</li>
        )}
        {place && (
          <li className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1">
            <Icon name="pin" className="h-3.5 w-3.5" />
            {place}
          </li>
        )}
        <li className="rounded-full border border-white/20 bg-white/5 px-3 py-1">
          Miembro desde {formatInstant(profile.createdAt)}
        </li>
      </ul>
    </GlassCard>
  )
}

export default AvatarPicker
