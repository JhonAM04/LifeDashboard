import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import AnimatedBackground from "../Components/AnimatedBackground"
import Field from "../Components/Field"
import Icon from "../Components/Icon"
import useApi from "../Hooks/UseApi"
import useEmailVerification, { CODE_LIFETIME_MINUTES } from "../Hooks/UseEmailVerification"
import { Paths } from "../Routes/Route"
import { COUNTRIES, DEFAULT_COUNTRY, currencyForCountry } from "../Utils/Countries"
import { DEFAULT_CURRENCY, currencyOptions } from "../Utils/Currencies"
import { PASSWORD_MAX, PASSWORD_MIN, PASSWORD_RULE_TEXT, isValidPassword } from "../Utils/Password"

const MODES = {
  login: "login",
  register: "register",
}

const FEATURES = [
  { title: "Finanzas", text: "Ingresos, gastos y control de tu presupuesto", icon: "wallet" },
  { title: "Tareas", text: "Organiza tus pendientes y prioridades", icon: "check" },
  { title: "Recordatorios", text: "Nunca olvides lo importante", icon: "bell" },
]

// País y moneda principal que se piden al registrarse (la moneda se sugiere según el país y se puede cambiar)
const INITIAL_FORM = { fullName: "", email: "", password: "", country: DEFAULT_COUNTRY, currency: DEFAULT_CURRENCY }
const { frequent: FREQUENT_OPTIONS, others: OTHER_OPTIONS } = currencyOptions(DEFAULT_CURRENCY)

const LoginView = () => {
  const [mode, setMode] = useState(MODES.login)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)
  const { apiLogin } = useApi()
  const verification = useEmailVerification()
  const navigate = useNavigate()
  const location = useLocation()

  const isRegister = mode === MODES.register
  const busy = loading || verification.loading
  const credentialsReady = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    isValidPassword(form.password) && form.fullName.trim() !== ""
  const passwordInvalid = form.password.length > 0 && !isValidPassword(form.password)
  const canSend = credentialsReady && !busy && verification.resendSeconds === 0
  const canSubmit = !busy && (isRegister ? verification.canVerify : form.email.trim() !== "" && isValidPassword(form.password))
  const credentialsLocked = busy || (isRegister && !!verification.pendingEmail)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  // Elegir el país sugiere su moneda
  const handleCountry = (e) => {
    const country = e.target.value
    setForm((prev) => ({ ...prev, country, currency: currencyForCountry(country) ?? prev.currency }))
  }

  const switchMode = (next) => {
    if (next === mode || busy) return
    verification.resetVerification()
    setMode(next)
    setShowPassword(false)
    setForm((prev) => ({ ...prev, password: "" }))
  }

  const sendCode = async () => {
    if (!canSend) return
    try {
      if (await verification.sendCode(form)) {
        toast.success("Código enviado", { description: `Revisa tu correo e ingresa los 6 dígitos. Expira en ${CODE_LIFETIME_MINUTES} minutos.` })
      }
    } catch (error) {
      toast.error("No se pudo enviar el código", { description: error.message })
    }
  }

  const changeRegistrationEmail = () => {
    if (busy) return
    verification.resetVerification()
    setForm(INITIAL_FORM)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canSubmit) return
    if (!isRegister) setLoading(true)

    try {
      if (isRegister) {
        const session = await verification.verifyCode()
        if (!session) return
        toast.success("Cuenta creada", { description: "Tu correo ha sido verificado." })
        navigate(Paths.Home, { replace: true })
      } else {
        const { fullName } = await apiLogin({ ...form, email: form.email.trim() })
        toast.success(`¡Bienvenido, ${fullName}!`)
        navigate(location.state?.from?.pathname ?? Paths.Home, { replace: true })
      }
    } catch (error) {
      toast.error(isRegister ? "No se pudo crear la cuenta" : "No se pudo iniciar sesión", {
        description: error.message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-white">
      <AnimatedBackground />

      <div className="relative z-10 grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
        {/* Marca / propuesta de valor */}
        <section className="animate-rise text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-white/80 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Tu vida, en un solo lugar
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Life{" "}
            <span className="bg-linear-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
              Dashboard
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-md text-base text-white/65 lg:mx-0 lg:text-lg">
            Gestiona tu dinero, tus tareas y tus recordatorios desde un único panel pensado para ti.
          </p>

          <ul className="mt-9 hidden max-w-md space-y-3 lg:block">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-violet-200">
                  <Icon name={f.icon} />
                </span>
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="text-sm text-white/55">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Tarjeta de vidrio */}
        <section className="animate-rise [animation-delay:150ms]">
          <div className="mx-auto w-full max-w-md animate-glass-float motion-reduce:animate-none">
            <div className="relative overflow-hidden rounded-3xl border border-white/25 bg-white/10 p-7 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-150 sm:p-9">
              {/* Reflejo del vidrio */}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/25 via-white/5 to-transparent" />
              <div className="pointer-events-none absolute -left-1/4 -top-1/2 h-full w-1/2 rotate-12 bg-linear-to-r from-transparent via-white/10 to-transparent" />

              <div className="relative">
                <h2 className="text-2xl font-semibold">
                  {isRegister ? "Crea tu cuenta" : "Bienvenido de nuevo"}
                </h2>
                <p className="mt-1 text-sm text-white/60">
                  {isRegister
                    ? "Empieza a tomar el control de tu vida"
                    : "Ingresa para ver tu panel"}
                </p>

                {/* Selector login / registro */}
                <div className="relative mt-6 grid grid-cols-2 rounded-xl border border-white/15 bg-black/20 p-1">
                  <span
                    className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-300 ease-out ${
                      isRegister ? "translate-x-full" : "translate-x-0"
                    }`}
                  />
                  {[
                    [MODES.login, "Iniciar sesión"],
                    [MODES.register, "Registrarse"],
                  ].map(([value, text]) => (
                    <button
                      key={value}
                      type="button"
                      disabled={busy}
                      onClick={() => switchMode(value)}
                      aria-pressed={mode === value}
                      className={`relative z-10 cursor-pointer rounded-lg py-2 text-sm font-medium transition-colors ${
                        mode === value ? "text-white" : "text-white/55 hover:text-white/80"
                      }`}
                    >
                      {text}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="mt-6">
                  {/* Nombre completo: solo en registro */}
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isRegister ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                    aria-hidden={!isRegister}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4">
                        <Field
                          id="fullName"
                          name="fullName"
                          label="Nombre completo"
                          icon="user"
                          type="text"
                          autoComplete="name"
                          placeholder="Tu nombre y apellido"
                          value={form.fullName}
                          onChange={handleChange}
                          required={isRegister}
                          disabled={!isRegister || credentialsLocked}
                          tabIndex={isRegister ? 0 : -1}
                        />
                      </div>
                    </div>
                  </div>

                  {/* País y moneda principal: solo en registro */}
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isRegister ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                    aria-hidden={!isRegister}
                  >
                    <div className="overflow-hidden">
                      <div className="space-y-4 pb-4">
                        <Field
                          as="select"
                          id="country"
                          name="country"
                          label="País"
                          icon="pin"
                          value={form.country}
                          onChange={handleCountry}
                          disabled={!isRegister || credentialsLocked}
                          tabIndex={isRegister ? 0 : -1}
                        >
                          {COUNTRIES.map((country) => (
                            <option key={country.code} value={country.name} className="bg-slate-900">
                              {country.name}
                            </option>
                          ))}
                        </Field>
                        <div>
                          <Field
                            as="select"
                            id="currency"
                            name="currency"
                            label="Moneda principal"
                            icon="globe"
                            value={form.currency}
                            onChange={handleChange}
                            disabled={!isRegister || credentialsLocked}
                            tabIndex={isRegister ? 0 : -1}
                          >
                            <optgroup label="Más usadas" className="bg-slate-900">
                              {FREQUENT_OPTIONS.map((c) => (
                                <option key={c.code} value={c.code} className="bg-slate-900">
                                  {c.code} · {c.name}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Todas las monedas" className="bg-slate-900">
                              {OTHER_OPTIONS.map((c) => (
                                <option key={c.code} value={c.code} className="bg-slate-900">
                                  {c.code} · {c.name}
                                </option>
                              ))}
                            </optgroup>
                          </Field>
                          <p className="mt-1.5 text-xs text-white/45">
                            Con ella verás tu saldo y tus gráficos. Después de tu primer movimiento ya no se puede cambiar.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Field
                      id="email"
                      name="email"
                      label="Correo electrónico"
                      icon="mail"
                      type="email"
                      autoComplete="email"
                      placeholder="tu@correo.com"
                      value={form.email}
                      onChange={handleChange}
                      required
                      disabled={credentialsLocked}
                    />

                    <Field
                      id="password"
                      name="password"
                      label="Contraseña"
                      icon="lock"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={handleChange}
                      required
                      minLength={PASSWORD_MIN}
                      maxLength={PASSWORD_MAX}
                      disabled={credentialsLocked}
                      trailing={
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-white/50 transition-colors hover:text-white"
                        >
                          <Icon name={showPassword ? "eyeOff" : "eye"} className="h-[1.15rem] w-[1.15rem]" />
                        </button>
                      }
                    />
                    {passwordInvalid && (
                      <p role="alert" className="-mt-2 flex items-center gap-1.5 text-xs text-rose-200">
                        <Icon name="alert" className="h-3.5 w-3.5" />
                        {PASSWORD_RULE_TEXT}
                      </p>
                    )}

                    {isRegister && (
                      <div className="space-y-3">
                        <Field
                          id="verificationCode"
                          name="verificationCode"
                          label="Código de verificación"
                          hint="6 dígitos"
                          icon="check"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          placeholder="000000"
                          value={verification.code}
                          onChange={(event) => verification.updateCode(event.target.value)}
                          disabled={busy || !verification.pendingEmail}
                          required
                          aria-invalid={!!verification.codeError}
                          aria-describedby="verificationMessage"
                          className="tracking-[0.35em] aria-invalid:border-rose-400/70"
                        />
                        <p id="verificationMessage" role={verification.codeError ? "alert" : "status"}
                          className={`text-xs leading-relaxed ${verification.codeError ? "text-rose-300" : "text-white/60"}`}>
                          {verification.codeError || (verification.pendingEmail
                            ? `Enviamos el código a ${verification.pendingEmail}. Revisa también la carpeta de spam. Expira en ${CODE_LIFETIME_MINUTES} minutos.`
                            : "Completa tus datos y solicita el código para verificar tu correo.")}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <button type="button" onClick={sendCode} disabled={!canSend}
                            className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50">
                            {verification.loading ? "Procesando..." : verification.resendSeconds > 0
                              ? `Reenviar en ${verification.resendSeconds}s`
                              : verification.pendingEmail ? "Reenviar código" : "Enviar código"}
                          </button>
                          {verification.pendingEmail && (
                            <button type="button" onClick={changeRegistrationEmail} disabled={busy}
                              className="cursor-pointer text-xs text-white/70 underline-offset-4 hover:text-white hover:underline disabled:opacity-50">
                              Usar otro correo
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="mt-7 w-full cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 py-3 font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
                  >
                    {busy
                      ? "Procesando..."
                      : isRegister
                        ? "Crear cuenta"
                        : "Iniciar sesión"}
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-white/60">
                  {isRegister ? "¿Ya tienes una cuenta?" : "¿Aún no tienes cuenta?"}{" "}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => switchMode(isRegister ? MODES.login : MODES.register)}
                    className="cursor-pointer font-medium text-white underline-offset-4 hover:underline"
                  >
                    {isRegister ? "Inicia sesión" : "Regístrate"}
                  </button>
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default LoginView
