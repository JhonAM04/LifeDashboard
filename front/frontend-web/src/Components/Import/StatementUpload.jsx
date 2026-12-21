import { useRef, useState } from "react"
import { IMPORT_BANKS_TEXT, IMPORT_INTRO, PDF_PASSWORD_HINT } from "../../Utils/Import"
import GlassCard from "../Dashboard/GlassCard"
import Field from "../Field"
import Icon from "../Icon"

const MAX_BYTES = 5 * 1024 * 1024

const primaryButton =
  "cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"

// Primer paso: explicar qué se puede importar y elegir el PDF (también se puede arrastrar). Si el PDF tiene contraseña, la pide.
// onRead(file, password) debe devolver una promesa; needsPassword y error los decide quien llama según la respuesta del servidor.
// title/intro/banksText son los de un estado de cuenta de banco por defecto; el import de tarjeta de crédito los cambia.
const StatementUpload = ({
  busy,
  needsPassword,
  error,
  onRead,
  title = "Carga tus movimientos de meses anteriores",
  intro = IMPORT_INTRO,
  banksText = IMPORT_BANKS_TEXT,
}) => {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [password, setPassword] = useState("")
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState(null)

  const choose = (picked) => {
    if (!picked) return
    if (!/\.pdf$/i.test(picked.name) && picked.type !== "application/pdf") {
      setLocalError("Elige el estado de cuenta en PDF.")
      return
    }
    if (picked.size > MAX_BYTES) {
      setLocalError("El archivo es demasiado pesado (el máximo es 5 MB).")
      return
    }
    setLocalError(null)
    setFile(picked)
    setPassword("")
    onRead(picked, undefined).catch(() => {})
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    choose(e.dataTransfer.files?.[0])
  }

  const submitPassword = (e) => {
    e.preventDefault()
    onRead(file, password).catch(() => {})
  }

  const shownError = localError ?? error

  return (
    <GlassCard className="p-5 sm:p-6" delay={60}>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm text-white/70">{intro}</p>
      <p className="mt-1 flex items-center gap-2 text-sm text-white/70">
        <Icon name="bank" className="h-4 w-4 shrink-0 text-sky-200" />
        {banksText}
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`mt-5 flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          dragging ? "border-violet-300 bg-violet-500/15" : "border-white/20 bg-white/5"
        }`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white/70">
          <Icon name="download" className="h-7 w-7" />
        </span>
        <p className="mt-3 text-sm font-medium">{file ? file.name : "Arrastra aquí tu estado de cuenta en PDF"}</p>
        <p className="mt-1 text-xs text-white/50">o elígelo desde tu computadora · hasta 5 MB</p>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Elegir el PDF del estado de cuenta"
          onChange={(e) => {
            choose(e.target.files?.[0])
            e.target.value = ""
          }}
        />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={`${primaryButton} mt-5`}>
          {busy ? "Leyendo..." : file ? "Elegir otro PDF" : "Elegir PDF"}
        </button>
      </div>

      {needsPassword && (
        <form onSubmit={submitPassword} className="mt-5 space-y-3">
          <Field
            id="statement-password"
            label="Contraseña del PDF"
            hint={PDF_PASSWORD_HINT}
            icon="lock"
            type="password"
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          <button type="submit" disabled={busy || !password} className={primaryButton}>
            {busy ? "Leyendo..." : "Leer el PDF"}
          </button>
        </form>
      )}

      {shownError && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          {shownError}
        </p>
      )}

      <p className="mt-5 flex items-start gap-2 text-xs text-white/50">
        <Icon name="lock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Tu PDF se lee en el momento y no se guarda. Solo se guardan los movimientos que tú confirmes, nunca tu DNI ni tus datos de cuenta.
        </span>
      </p>
    </GlassCard>
  )
}

export default StatementUpload
