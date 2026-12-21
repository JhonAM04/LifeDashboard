import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import GlassCard from "../Components/Dashboard/GlassCard"
import Field from "../Components/Field"
import Icon from "../Components/Icon"
import useApi from "../Hooks/UseApi"
import useMainCurrency from "../Hooks/UseCurrency"
import useExchangeRates from "../Hooks/UseExchangeRates"
import { Paths } from "../Routes/Route"
import { COUNTRIES, currencyForCountry } from "../Utils/Countries"
import { currencyByCode, currencyLabel, currencyOptions, FREQUENT_CURRENCIES, symbolOf } from "../Utils/Currencies"
import { formatDate, formatMoney } from "../Utils/Format"
import { formatRate } from "../Utils/Rates"

// Las monedas con las que se muestra el tipo de cambio de referencia
const REFERENCE = FREQUENT_CURRENCIES.slice(1, 9)

const Section = ({ title, text, delay, children }) => (
  <GlassCard className="p-5 sm:p-6" delay={delay}>
    <h2 className="text-lg font-semibold">{title}</h2>
    {text && <p className="mt-1 text-sm text-white/55">{text}</p>}
    <div className="mt-4">{children}</div>
  </GlassCard>
)

// Ajustes → Moneda: la moneda principal (en la que se ven todos tus montos) y los tipos de cambio de referencia.
const CurrencyView = () => {
  const { apiGetMainCurrency, apiSetMainCurrency } = useApi()
  const main = useMainCurrency()
  const { data: ratesInfo, rateFor, status } = useExchangeRates()
  const [state, setState] = useState({ loading: true, canChange: false, country: "" })
  const [form, setForm] = useState({ country: "", currency: main })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiGetMainCurrency()
      .then((data) => {
        if (cancelled) return
        setState({ loading: false, canChange: data.canChange, country: data.country ?? "" })
        setForm({ country: data.country ?? "", currency: data.currency })
      })
      .catch((error) => {
        if (cancelled) return
        setState((prev) => ({ ...prev, loading: false }))
        toast.error("No se pudo cargar tu moneda", { description: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [apiGetMainCurrency])

  const { frequent, others } = useMemo(() => currencyOptions(main), [main])
  const current = currencyByCode(main)
  const changed = form.currency !== main || form.country.trim() !== state.country

  // Elegir un país sugiere su moneda (se puede cambiar después)
  const handleCountry = (e) => {
    const country = e.target.value
    setForm((prev) => ({ ...prev, country, currency: state.canChange ? (currencyForCountry(country) ?? prev.currency) : prev.currency }))
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiSetMainCurrency({ currency: form.currency, country: form.country || undefined })
      setState((prev) => ({ ...prev, country: form.country }))
      toast.success("Moneda actualizada", { description: currencyLabel(form.currency) })
    } catch (error) {
      toast.error("No se pudo guardar", { description: error.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <Link
          to={Paths.Settings}
          className="inline-flex items-center gap-1 text-sm text-white/55 transition hover:text-white focus:outline-none focus-visible:underline"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Ajustes
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Moneda</h1>
        <p className="mt-1 text-sm text-white/55">
          Tu moneda principal es en la que ves tu saldo, tus gráficos y todo tu dinero. Cada gasto o ingreso puede registrarse en otra moneda y se convierte.
        </p>
      </header>

      <Section title="Moneda principal" delay={60}>
        <div className="mb-5 flex items-center gap-4 rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
          <span className="flex h-12 min-w-12 items-center justify-center rounded-xl bg-white/10 px-2 text-lg font-bold text-violet-100">{symbolOf(main)}</span>
          <div className="min-w-0">
            <p className="font-semibold">{current?.name ?? main}</p>
            <p className="text-sm text-white/55">
              {main} · así se verán tus montos: {formatMoney(1234.5)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Field
            as="select"
            id="currency-country"
            label="País"
            icon="pin"
            value={form.country}
            onChange={handleCountry}
            disabled={state.loading || saving}
          >
            <option value="" className="bg-slate-900">
              Sin elegir
            </option>
            {COUNTRIES.map((country) => (
              <option key={country.code} value={country.name} className="bg-slate-900">
                {country.name}
              </option>
            ))}
          </Field>

          <Field
            as="select"
            id="currency-main"
            label="Moneda principal"
            hint={state.canChange ? undefined : "No se puede cambiar"}
            icon="globe"
            value={form.currency}
            onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value }))}
            disabled={state.loading || saving || !state.canChange}
            className={state.canChange ? "" : "opacity-60"}
          >
            <optgroup label="Más usadas" className="bg-slate-900">
              {frequent.map((c) => (
                <option key={c.code} value={c.code} className="bg-slate-900">
                  {c.code} · {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Todas las monedas" className="bg-slate-900">
              {others.map((c) => (
                <option key={c.code} value={c.code} className="bg-slate-900">
                  {c.code} · {c.name}
                </option>
              ))}
            </optgroup>
          </Field>

          {!state.loading &&
            (state.canChange ? (
              <p className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/65">
                <Icon name="alert" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-200" />
                Puedes cambiarla ahora porque aún no registras nada. Cuando guardes tu primer movimiento, esta moneda ya no se podrá cambiar.
              </p>
            ) : (
              <p className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/65">
                <Icon name="lock" className="mt-0.5 h-4.5 w-4.5 shrink-0 text-white/50" />
                Ya tienes movimientos registrados, así que la moneda principal no se puede cambiar: todos tus montos están guardados en ella. Si necesitas
                otra, crea una cuenta nueva. Lo que sí puedes es registrar cada gasto o ingreso en la moneda que quieras.
              </p>
            ))}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving || state.loading || !changed}
              className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </Section>

      <Section
        title="Tipos de cambio"
        text={`Referencia de hoy frente a tu moneda principal (${main}). Al registrar un gasto o ingreso en otra moneda puedes usar este tipo de cambio o escribir el de tu banco.`}
        delay={120}
      >
        {status === "failed" || (status === "ready" && !ratesInfo?.updatedAt) ? (
          <p className="text-sm text-white/55">Hoy no tenemos los tipos de cambio. Puedes seguir registrando en otras monedas escribiendo el tipo de cambio tú mismo.</p>
        ) : (
          <>
            <ul className="grid gap-2 sm:grid-cols-2">
              {REFERENCE.filter((code) => code !== main).map((code) => {
                const rate = rateFor(code, main)
                return (
                  <li key={code} className="flex items-baseline justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm">
                    <span className="text-white/70">1 {symbolOf(code)}</span>
                    <span className="font-semibold tabular-nums text-white">{rate ? `${symbolOf(main)} ${formatRate(rate)}` : "—"}</span>
                  </li>
                )
              })}
            </ul>
            {ratesInfo?.updatedAt && (
              <p className="mt-3 text-xs text-white/45">
                Actualizado el {formatDate(ratesInfo.updatedAt)}. Son tipos de cambio de referencia, no los de tu banco.{" "}
                <a href={ratesInfo.attributionUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">
                  Rates By {ratesInfo.attributionName}
                </a>
              </p>
            )}
          </>
        )}
      </Section>
    </div>
  )
}

export default CurrencyView
