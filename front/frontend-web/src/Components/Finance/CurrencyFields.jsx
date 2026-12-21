import { useMemo } from "react"
import { currencyOptions, symbolOf } from "../../Utils/Currencies"
import { formatDate, formatMoney } from "../../Utils/Format"
import { formatRate, rateText } from "../../Utils/Rates"
import Field from "../Field"
import Icon from "../Icon"

// Moneda de un monto y, si no es la principal, su tipo de cambio. Va debajo del campo del monto.
//   money: lo que devuelve useMoneyField (moneda, tipo de cambio escrito, conversión estimada...)
//   locked: la moneda no se puede cambiar (editando una suscripción: su monto está escrito en ella)
//   mode: "rate" = el usuario puede escribir el tipo de cambio (gastos e ingresos, que se convierten al guardar)
//         "charge" = cada cobro se convierte con el cambio del día (suscripciones y cuotas): solo se informa
//   perCharge: en mode "charge", lo que se muestra como equivalente va "por cobro" o "por cuota"
const CurrencyFields = ({ id, money, locked = false, mode = "rate", perCharge = "por cobro" }) => {
  const { frequent, others } = useMemo(() => currencyOptions(money.main), [money.main])
  const info = money.ratesInfo
  const loading = money.ratesStatus === "loading" || money.ratesStatus === "idle"
  const hasEquivalent = Number.isFinite(money.converted) && money.converted > 0

  return (
    <div className="space-y-3">
      <Field
        as="select"
        id={`${id}-currency`}
        label="Moneda"
        hint={locked ? "No se puede cambiar" : undefined}
        icon="globe"
        value={money.currency}
        onChange={(e) => money.setCurrency(e.target.value)}
        disabled={locked}
        className={locked ? "opacity-60" : ""}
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

      {money.foreign && (
        <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm" aria-live="polite">
          {mode === "rate" ? (
            <>
              <label htmlFor={`${id}-rate`} className="block font-medium text-white/80">
                Tipo de cambio
                <span className="ml-1.5 text-xs font-normal text-white/40">{money.auto ? "Opcional: sin escribir usamos el de hoy" : "Escríbelo tú"}</span>
              </label>
              <div className="mt-2 flex items-center gap-2 text-white/70">
                <span className="whitespace-nowrap">1 {symbolOf(money.currency)} =</span>
                <input
                  id={`${id}-rate`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={money.rate}
                  onChange={(e) => money.setRate(e.target.value)}
                  placeholder={money.auto ? formatRate(money.auto) : "0.0000"}
                  aria-invalid={money.rateInvalid}
                  className="min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-white placeholder-white/35 outline-none transition focus:border-white/50 focus:bg-white/15 focus:ring-4 focus:ring-violet-400/25 aria-invalid:border-rose-400/70"
                />
                <span className="whitespace-nowrap">{symbolOf(money.main)}</span>
              </div>

              {money.rateInvalid ? (
                <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-rose-200">
                  <Icon name="alert" className="h-3.5 w-3.5" />
                  Escribe un tipo de cambio mayor a cero, por ejemplo 3.45
                </p>
              ) : !money.auto && !money.rate.trim() ? (
                <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-amber-200">
                  <Icon name="alert" className="h-3.5 w-3.5" />
                  {loading ? "Buscando el tipo de cambio de hoy..." : "No tenemos el tipo de cambio de hoy para esta moneda: escríbelo para poder guardar."}
                </p>
              ) : hasEquivalent ? (
                <p className="mt-2 text-white/80">
                  Equivale a <span className="font-semibold text-white">≈ {formatMoney(money.converted, money.main)}</span>
                </p>
              ) : null}

              {info?.updatedAt && (
                <p className="mt-2 text-xs text-white/45">
                  Tipo de cambio de referencia, actualizado el {formatDate(info.updatedAt)}. Si tu banco usó otro, escríbelo.{" "}
                  <a href={info.attributionUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">
                    Rates By {info.attributionName}
                  </a>
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-white/80">
                {money.auto ? (
                  <>
                    Cada cobro se convierte con el tipo de cambio del día. Hoy: <span className="font-semibold text-white">{rateText(money.currency, money.main, money.auto)}</span>
                    {hasEquivalent && (
                      <>
                        {" "}
                        (<span className="font-semibold text-white">≈ {formatMoney(money.converted, money.main)}</span> {perCharge})
                      </>
                    )}
                  </>
                ) : loading ? (
                  "Buscando el tipo de cambio de hoy..."
                ) : (
                  <span className="flex items-center gap-1.5 text-amber-200">
                    <Icon name="alert" className="h-3.5 w-3.5 shrink-0" />
                    Hoy no tenemos el tipo de cambio de esta moneda, así que no se puede crear. Inténtalo más tarde.
                  </span>
                )}
              </p>
              {info?.updatedAt && money.auto && (
                <p className="mt-2 text-xs text-white/45">
                  Actualizado el {formatDate(info.updatedAt)}.{" "}
                  <a href={info.attributionUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-white">
                    Rates By {info.attributionName}
                  </a>
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default CurrencyFields
