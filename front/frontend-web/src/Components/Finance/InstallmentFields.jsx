import { formatDate, formatMoney } from "../../Utils/Format"
import { INSTALLMENTS_MAX, INSTALLMENTS_MIN, lastInstallmentDate } from "../../Utils/Installments"
import Field from "../Field"
import Icon from "../Icon"
import Segmented from "../Segmented"

const MODES = [
  { value: "price", label: "Tengo el precio" },
  { value: "payment", label: "Tengo la cuota" },
]

const Row = ({ label, children, strong = false }) => (
  <div className="flex items-baseline justify-between gap-4 py-1">
    <dt className="text-white/55">{label}</dt>
    <dd className={`text-right tabular-nums ${strong ? "font-semibold text-white" : "text-white/85"}`}>{children}</dd>
  </div>
)

// Lo que se pagará en total, el interés y cuándo termina, con lo que el usuario va escribiendo (en la moneda del plan)
const Summary = ({ plan, nextDate, currency }) => {
  if (plan.error) {
    return (
      <p role="alert" className="flex items-start gap-2 rounded-2xl border border-rose-300/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
        <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
        {plan.error}
      </p>
    )
  }

  if (!plan.ready) {
    return (
      <p className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white/55">
        Completa los datos y te mostramos cuánto pagarás en total.
      </p>
    )
  }

  const { summary } = plan
  const remaining = plan.count - plan.paid
  const interestKnown = summary.totalInterest != null

  return (
    <div aria-live="polite" className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm">
      <p className="text-xs text-white/55">Pagarás</p>
      <p className="text-2xl font-bold tracking-tight text-white">
        {formatMoney(plan.payment, currency)} <span className="text-sm font-medium text-white/55">× {remaining} {remaining === 1 ? "cuota" : "cuotas"}</span>
      </p>
      <dl className="mt-2 border-t border-white/10 pt-2">
        <Row label="Total de las cuotas">{formatMoney(summary.totalToPay, currency)}</Row>
        {plan.paid > 0 && <Row label="Deuda que te queda">{formatMoney(summary.remainingDebt, currency)}</Row>}
        {interestKnown && (
          <Row label="Interés total" strong={summary.totalInterest > 0}>
            {summary.totalInterest > 0 ? `${formatMoney(summary.totalInterest, currency)} · TEA ${Number(summary.annualRatePercent.toFixed(1))} %` : "Sin intereses"}
          </Row>
        )}
        {interestKnown && summary.totalInterest > 0 && plan.paid > 0 && (
          <Row label="Interés que te falta pagar">{formatMoney(summary.remainingInterest, currency)}</Row>
        )}
        {nextDate && <Row label="Última cuota">{formatDate(lastInstallmentDate(nextDate, remaining))}</Row>}
      </dl>
      {!interestKnown && <p className="mt-2 text-xs text-white/45">Escribe el precio al contado y calculamos cuánto pagas de interés.</p>}
    </div>
  )
}

// Campos de una compra a cuotas dentro del formulario de gastos. form guarda todo como texto (mode, price, payment, count,
// paid, tea); plan es el resultado de planFromForm; nextDate es la fecha de la próxima cuota ("YYYY-MM-DD" o "");
// currency es la moneda en la que se escriben el precio y la cuota (la principal si falta).
const InstallmentFields = ({ form, onChange, onMode, plan, nextDate, currency }) => (
  <div className="space-y-4">
    <div>
      <p className="mb-1.5 text-sm font-medium text-white/80">¿Qué datos tienes?</p>
      <Segmented options={MODES} value={form.mode} onChange={onMode} label="Datos de la compra a cuotas" />
    </div>

    {form.mode === "price" ? (
      <>
        <Field
          id="installment-price"
          name="price"
          label="Precio total"
          hint="Lo que cuesta la compra"
          icon="wallet"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          value={form.price}
          onChange={onChange}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="installment-count"
            name="count"
            label="Número de cuotas"
            icon="repeat"
            type="number"
            inputMode="numeric"
            step="1"
            min={INSTALLMENTS_MIN}
            max={INSTALLMENTS_MAX}
            placeholder="Ej. 12"
            value={form.count}
            onChange={onChange}
            required
          />
          <Field
            id="installment-tea"
            name="tea"
            label="Interés (TEA)"
            hint="Opcional"
            icon="trendUp"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0 = sin intereses"
            value={form.tea}
            onChange={onChange}
          />
        </div>
      </>
    ) : (
      <>
        <Field
          id="installment-payment"
          name="payment"
          label="Valor de cada cuota"
          icon="wallet"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          value={form.payment}
          onChange={onChange}
          required
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="installment-count"
            name="count"
            label="Número de cuotas"
            icon="repeat"
            type="number"
            inputMode="numeric"
            step="1"
            min={INSTALLMENTS_MIN}
            max={INSTALLMENTS_MAX}
            placeholder="Ej. 12"
            value={form.count}
            onChange={onChange}
            required
          />
          <Field
            id="installment-price"
            name="price"
            label="Precio al contado"
            hint="Opcional"
            icon="tag"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            placeholder="Para calcular el interés"
            value={form.price}
            onChange={onChange}
          />
        </div>
      </>
    )}

    <Field
      id="installment-paid"
      name="paid"
      label="Cuotas que ya pagaste"
      hint="Opcional"
      icon="check"
      type="number"
      inputMode="numeric"
      step="1"
      min="0"
      placeholder="0"
      value={form.paid}
      onChange={onChange}
    />

    <Summary plan={plan} nextDate={nextDate} currency={currency} />
  </div>
)

export default InstallmentFields
