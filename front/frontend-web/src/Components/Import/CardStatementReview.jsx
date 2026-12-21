import { useState } from "react"
import { formatDate, formatMoney } from "../../Utils/Format"
import {
  buildCardImportRequest,
  canSelectInstallment,
  canSelectMovement,
  cardSelectionSummary,
  formatUsedLine,
  initialInstallmentSelection,
  initialMovementSelection,
  missingInstallmentCategories,
  missingMovementCategories,
} from "../../Utils/CardImport"
import CreditCardSelect from "../Finance/CreditCardSelect"
import GlassCard from "../Dashboard/GlassCard"
import Icon from "../Icon"

const selectClass =
  "scheme-dark w-full cursor-pointer rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs text-white outline-none transition focus:border-white/50 focus:ring-2 focus:ring-violet-400/25"

const ghostButton =
  "cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"

const Stat = ({ label, value }) => (
  <div>
    <dt className="text-xs text-white/50">{label}</dt>
    <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
  </div>
)

const CategorySelect = ({ value, onChange, categories, disabled, label }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} disabled={disabled} className={`${selectClass} ${disabled ? "opacity-40" : ""}`}>
    <option value="" disabled className="bg-slate-900">
      Elige una
    </option>
    {categories.map((c) => (
      <option key={c.id} value={c.id} className="bg-slate-900">
        {c.name}
      </option>
    ))}
  </select>
)

// Segundo paso: lo que se leyó del estado de cuenta de la tarjeta, para elegir la tarjeta y revisar antes de guardar.
// onImport(request) debe devolver una promesa; onCancel vuelve a elegir otro PDF.
const CardStatementReview = ({ preview, categories, creditCards, banks, importing, onCreateCreditCard, onCreateBank, onImport, onCancel }) => {
  const { movements, installmentMovements } = preview
  const [cardId, setCardId] = useState("")
  const [selectedMovements, setSelectedMovements] = useState(() => initialMovementSelection(movements))
  const [movementCategoryIds, setMovementCategoryIds] = useState(() => movements.map(() => ""))
  const [selectedInstallments, setSelectedInstallments] = useState(() => initialInstallmentSelection(installmentMovements))
  const [installmentCategoryIds, setInstallmentCategoryIds] = useState(() => installmentMovements.map(() => ""))

  const charges = movements.filter((m) => m.isCharge)
  const payments = movements.filter((m) => !m.isCharge)
  const summary = cardSelectionSummary(movements, selectedMovements, installmentMovements, selectedInstallments)
  const missing = missingMovementCategories(movements, selectedMovements, movementCategoryIds) + missingInstallmentCategories(installmentMovements, selectedInstallments, installmentCategoryIds)
  const importedCount = movements.filter((m) => m.status === "imported").length + installmentMovements.filter((i) => i.status === "imported").length
  const canImport = summary.count > 0 && missing === 0 && cardId !== "" && !importing

  const toggleMovement = (index) => setSelectedMovements((prev) => prev.map((v, i) => (i === index ? !v : v)))
  const setMovementCategory = (index, id) => setMovementCategoryIds((prev) => prev.map((v, i) => (i === index ? id : v)))
  const applyToAllMovements = (id) => setMovementCategoryIds((prev) => prev.map(() => id))

  const toggleInstallment = (index) => setSelectedInstallments((prev) => prev.map((v, i) => (i === index ? !v : v)))
  const setInstallmentCategory = (index, id) => setInstallmentCategoryIds((prev) => prev.map((v, i) => (i === index ? id : v)))

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6" delay={0}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs text-white/50">Estado de cuenta de tarjeta leído</p>
            <h3 className="mt-0.5 text-lg font-semibold">
              {preview.bank} <span className="text-white/55">terminada en {preview.cardSuffix}</span>
            </h3>
            <p className="mt-0.5 text-sm text-white/60">
              Del {formatDate(preview.periodStart)} al {formatDate(preview.periodEnd)}
            </p>
          </div>
          <dl className="flex gap-8">
            <Stat label="Línea de crédito" value={formatMoney(preview.creditLine)} />
            <Stat label="Línea utilizada" value={formatUsedLine(preview)} />
          </dl>
        </div>

        {preview.warnings.length > 0 && (
          <div role="alert" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <p className="flex items-center gap-2 font-medium">
              <Icon name="alert" className="h-4.5 w-4.5 shrink-0" />
              Antes de importar
            </p>
            <ul className="mt-1.5 list-disc pl-9">
              {preview.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        {importedCount > 0 && <p className="mt-3 text-sm text-white/65">{importedCount} ya estaban importados y se omiten.</p>}
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" delay={30}>
        <h3 className="text-base font-semibold">¿A qué tarjeta pertenecen estos movimientos?</h3>
        <p className="mt-0.5 text-sm text-white/55">Elige una tarjeta que ya tengas, o crea una nueva con los datos de este estado de cuenta.</p>
        <div className="mt-4 max-w-sm">
          <CreditCardSelect
            id="card-import-select"
            label="Tarjeta de crédito"
            creditCards={creditCards}
            banks={banks}
            value={cardId}
            onChange={setCardId}
            onCreate={onCreateCreditCard}
            onCreateBank={onCreateBank}
          />
        </div>
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" delay={60}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">Compras y comisiones del período</h3>
            <p className="mt-0.5 text-sm text-white/55">Se guardan como gastos de la tarjeta que elijas arriba.</p>
          </div>
          {charges.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedMovements(movements.map((m) => canSelectMovement(m)))}
                className={`${ghostButton} px-3.5 py-1.5 text-xs`}
              >
                Marcar todos
              </button>
              <button type="button" onClick={() => setSelectedMovements(movements.map(() => false))} className={`${ghostButton} px-3.5 py-1.5 text-xs`}>
                Quitar todos
              </button>
            </div>
          )}
        </div>

        {charges.length > 0 && (
          <div className="mt-4 max-w-sm">
            <label htmlFor="card-import-all-category" className="mb-1.5 block text-sm font-medium text-white/80">
              Categoría para todos
            </label>
            <select id="card-import-all-category" defaultValue="" onChange={(e) => applyToAllMovements(e.target.value)} className={selectClass}>
              <option value="" disabled className="bg-slate-900">
                Elige una categoría
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-3xl text-sm">
            <thead>
              <tr className="border-b border-white/15 text-left text-xs text-white/55">
                <th className="w-10 py-3 pr-2 font-medium">
                  <span className="sr-only">Importar</span>
                </th>
                <th className="py-3 pr-4 font-medium">Fecha</th>
                <th className="py-3 pr-4 font-medium">Descripción</th>
                <th className="py-3 pr-4 text-right font-medium">Monto</th>
                <th className="w-48 py-3 pr-1 font-medium">Categoría</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m, i) => {
                const selectable = canSelectMovement(m)
                const isPayment = !m.isCharge
                return (
                  <tr key={i} className={`border-b border-white/5 last:border-0 ${!selectable ? "opacity-50" : "hover:bg-white/5"}`}>
                    <td className="py-3 pr-2">
                      {!isPayment && (
                        <input
                          type="checkbox"
                          checked={selectedMovements[i] && selectable}
                          disabled={!selectable || importing}
                          onChange={() => toggleMovement(i)}
                          aria-label={`Importar: ${m.description}`}
                          className="h-4.5 w-4.5 cursor-pointer accent-violet-500 disabled:cursor-not-allowed"
                        />
                      )}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-white/75">{formatDate(m.date)}</td>
                    <td className="max-w-72 py-3 pr-4">
                      <span className="block truncate font-medium text-white" title={m.description}>
                        {m.description}
                      </span>
                      <span className="text-xs text-white/45">
                        {isPayment ? "Pago realizado" : m.status === "imported" ? "Ya importado" : "Gasto"}
                      </span>
                    </td>
                    <td className={`whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums ${isPayment ? "text-emerald-200" : "text-rose-200"}`}>
                      {isPayment ? "−" : "+"} {formatMoney(m.amount)}
                    </td>
                    <td className="py-3 pr-1">
                      {!isPayment && selectable ? (
                        <CategorySelect
                          value={movementCategoryIds[i]}
                          onChange={(id) => setMovementCategory(i, id)}
                          categories={categories}
                          disabled={!selectedMovements[i] || importing}
                          label={`Categoría de: ${m.description}`}
                        />
                      ) : (
                        <span className="text-xs text-white/35">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {payments.length > 0 && (
          <p className="mt-3 text-xs text-white/45">
            Los pagos realizados son solo informativos: la deuda de tu tarjeta queda en {formatMoney(preview.usedLine)}, el monto que indica el banco.
          </p>
        )}
      </GlassCard>

      {installmentMovements.length > 0 && (
        <GlassCard className="p-5 sm:p-6" delay={90}>
          <h3 className="text-base font-semibold">Compras a cuotas de este período</h3>
          <p className="mt-0.5 text-sm text-white/55">
            Cada una crea un plan de cuotas con esta cuota ya registrada; las siguientes se irán cobrando los meses que vienen.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-4xl text-sm">
              <thead>
                <tr className="border-b border-white/15 text-left text-xs text-white/55">
                  <th className="w-10 py-3 pr-2 font-medium">
                    <span className="sr-only">Importar</span>
                  </th>
                  <th className="py-3 pr-4 font-medium">Descripción</th>
                  <th className="py-3 pr-4 font-medium">Compra</th>
                  <th className="py-3 pr-4 font-medium">Cuota</th>
                  <th className="py-3 pr-4 text-right font-medium">Precio</th>
                  <th className="py-3 pr-4 text-right font-medium">Esta cuota</th>
                  <th className="w-48 py-3 pr-1 font-medium">Categoría</th>
                </tr>
              </thead>
              <tbody>
                {installmentMovements.map((it, i) => {
                  const selectable = canSelectInstallment(it)
                  return (
                    <tr key={i} className={`border-b border-white/5 last:border-0 ${!selectable ? "opacity-50" : "hover:bg-white/5"}`}>
                      <td className="py-3 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedInstallments[i] && selectable}
                          disabled={!selectable || importing}
                          onChange={() => toggleInstallment(i)}
                          aria-label={`Importar: ${it.description}`}
                          className="h-4.5 w-4.5 cursor-pointer accent-violet-500 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="max-w-56 py-3 pr-4">
                        <span className="block truncate font-medium text-white" title={it.description}>
                          {it.description}
                        </span>
                        <span className="text-xs text-white/45">{it.status === "imported" ? "Ya importado" : "Cuotas"}</span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-white/75">{formatDate(it.purchaseDate)}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-white/75">
                        {it.currentInstallment}/{it.totalInstallments}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-right text-white/75 tabular-nums">{formatMoney(it.price)}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-right font-semibold text-rose-200 tabular-nums">{formatMoney(it.paymentAmount)}</td>
                      <td className="py-3 pr-1">
                        {selectable ? (
                          <CategorySelect
                            value={installmentCategoryIds[i]}
                            onChange={(id) => setInstallmentCategory(i, id)}
                            categories={categories}
                            disabled={!selectedInstallments[i] || importing}
                            label={`Categoría de: ${it.description}`}
                          />
                        ) : (
                          <span className="text-xs text-white/35">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      <GlassCard className="p-5 sm:p-6" delay={120}>
        <p className="text-sm text-white/80" aria-live="polite">
          {summary.count === 0 ? "No hay movimientos marcados." : `Vas a importar ${summary.count} ${summary.count === 1 ? "movimiento" : "movimientos"} (${formatMoney(summary.total)}).`}
        </p>
        <p className="mt-1 text-xs text-white/50">
          Se guardan como historial con su fecha real; la deuda de la tarjeta queda en {formatMoney(preview.usedLine)}, el monto que indica el banco.
        </p>

        {cardId === "" && (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm text-amber-200">
            <Icon name="alert" className="h-4 w-4 shrink-0" />
            Elige o crea la tarjeta a la que pertenecen estos movimientos.
          </p>
        )}
        {missing > 0 && (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm text-amber-200">
            <Icon name="alert" className="h-4 w-4 shrink-0" />
            Elige una categoría para {missing === 1 ? "el movimiento que falta" : `los ${missing} movimientos que faltan`}.
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={importing} className={ghostButton}>
            Elegir otro PDF
          </button>
          <button
            type="button"
            onClick={() =>
              onImport(buildCardImportRequest(preview, cardId, selectedMovements, movementCategoryIds, selectedInstallments, installmentCategoryIds)).catch(() => {})
            }
            disabled={!canImport}
            className="cursor-pointer rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importing ? "Importando..." : `Importar ${summary.count} ${summary.count === 1 ? "movimiento" : "movimientos"}`}
          </button>
        </div>
      </GlassCard>
    </div>
  )
}

export default CardStatementReview
