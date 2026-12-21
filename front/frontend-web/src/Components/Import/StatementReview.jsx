import { useState } from "react"
import { formatDate, formatMoney } from "../../Utils/Format"
import {
  MOVEMENT_STATUS,
  buildImportRequest,
  canSelect,
  initialSelection,
  missingCategories,
  originalAmountText,
  selectionSummary,
} from "../../Utils/Import"
import GlassCard from "../Dashboard/GlassCard"
import Icon from "../Icon"
import Switch from "../Switch"

const TONES = {
  success: "border-emerald-300/30 bg-emerald-500/15 text-emerald-200",
  warning: "border-amber-300/30 bg-amber-500/15 text-amber-200",
  muted: "border-white/10 bg-white/5 text-white/45",
}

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

// Segundo paso: lo que se leyó del PDF, para revisar antes de guardar. preview es la respuesta de la vista previa del servidor.
// onImport(request) debe devolver una promesa (importing la deja bloqueando los botones); onCancel vuelve a elegir otro PDF.
const StatementReview = ({ preview, categories, importing, onImport, onCancel }) => {
  const { movements } = preview
  const [selected, setSelected] = useState(() => initialSelection(movements))
  const [categoryIds, setCategoryIds] = useState(() => movements.map(() => ""))
  const [adjustBalance, setAdjustBalance] = useState(false)

  const summary = selectionSummary(movements, selected)
  const missing = missingCategories(movements, selected, categoryIds)
  const importedCount = movements.filter((m) => m.status === "imported").length
  const possibleCount = movements.filter((m) => m.status === "possible").length
  const debitCount = movements.filter((m) => m.isDebit).length
  const canImport = summary.count > 0 && missing === 0 && !importing

  const toggle = (index) => setSelected((prev) => prev.map((value, i) => (i === index ? !value : value)))
  const setCategory = (index, id) => setCategoryIds((prev) => prev.map((value, i) => (i === index ? id : value)))
  const applyToAll = (id) => setCategoryIds((prev) => prev.map((value, i) => (movements[i].isDebit ? id : value)))

  return (
    <div className="space-y-5">
      <GlassCard className="p-5 sm:p-6" delay={0}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs text-white/50">Estado de cuenta leído</p>
            <h3 className="mt-0.5 text-lg font-semibold">
              {preview.bank} · {preview.accountType.toLowerCase()} <span className="text-white/55">terminada en {preview.accountSuffix}</span>
            </h3>
            <p className="mt-0.5 text-sm text-white/60">
              Del {formatDate(preview.periodStart)} al {formatDate(preview.periodEnd)}
            </p>
          </div>
          <dl className="flex gap-8">
            <Stat label="Saldo anterior" value={formatMoney(preview.openingBalance)} />
            <Stat label="Saldo final" value={formatMoney(preview.closingBalance)} />
          </dl>
        </div>

        {preview.totalsOk ? (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
            <Icon name="check" className="h-4.5 w-4.5 shrink-0" />
            Los {movements.length} movimientos cuadran con el saldo del banco.
          </p>
        ) : (
          <div role="alert" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <p className="flex items-center gap-2 font-medium">
              <Icon name="alert" className="h-4.5 w-4.5 shrink-0" />
              Revisa con cuidado: algo no cuadra con el saldo del banco
            </p>
            <ul className="mt-1.5 list-disc pl-9">
              {preview.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        {(importedCount > 0 || possibleCount > 0) && (
          <p className="mt-3 text-sm text-white/65">
            {importedCount > 0 && `${importedCount} ya estaban importados y se omiten. `}
            {possibleCount > 0 && `${possibleCount} podrían ser gastos o ingresos que ya registraste a mano (mismo día y monto): revísalos, vienen sin marcar.`}
          </p>
        )}
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" delay={60}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">Elige qué importar</h3>
            <p className="mt-0.5 text-sm text-white/55">
              Los gastos son los cargos y los ingresos los abonos, incluidos Yape y Plin. Todo se guarda con el banco {preview.bank}.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSelected(movements.map((m) => canSelect(m)))} className={`${ghostButton} px-3.5 py-1.5 text-xs`}>
              Marcar todos
            </button>
            <button type="button" onClick={() => setSelected(movements.map(() => false))} className={`${ghostButton} px-3.5 py-1.5 text-xs`}>
              Quitar todos
            </button>
          </div>
        </div>

        {debitCount > 0 && (
          <div className="mt-4 max-w-sm">
            <label htmlFor="import-all-category" className="mb-1.5 block text-sm font-medium text-white/80">
              Categoría para todos los gastos
            </label>
            <select id="import-all-category" defaultValue="" onChange={(e) => applyToAll(e.target.value)} className={selectClass}>
              <option value="" disabled className="bg-slate-900">
                Elige una categoría
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-white/45">Después puedes cambiar la de cada gasto en la tabla.</p>
          </div>
        )}

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-4xl text-sm">
            <thead>
              <tr className="border-b border-white/15 text-left text-xs text-white/55">
                <th className="w-10 py-3 pr-2 font-medium">
                  <span className="sr-only">Importar</span>
                </th>
                <th className="py-3 pr-4 font-medium">Fecha</th>
                <th className="py-3 pr-4 font-medium">Descripción</th>
                <th className="py-3 pr-4 font-medium">Estado</th>
                <th className="py-3 pr-4 text-right font-medium">Monto</th>
                <th className="w-48 py-3 pr-1 font-medium">Categoría</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m, i) => {
                const status = MOVEMENT_STATUS[m.status]
                const original = originalAmountText(m)
                return (
                  <tr key={i} className={`border-b border-white/5 last:border-0 ${m.status === "imported" ? "opacity-50" : "hover:bg-white/5"}`}>
                    <td className="py-3 pr-2">
                      <input
                        type="checkbox"
                        checked={selected[i] && canSelect(m)}
                        disabled={!canSelect(m) || importing}
                        onChange={() => toggle(i)}
                        aria-label={`Importar: ${m.description}`}
                        className="h-4.5 w-4.5 cursor-pointer accent-violet-500 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-white/75">{formatDate(m.operationDate)}</td>
                    <td className="max-w-72 py-3 pr-4">
                      <span className="block truncate font-medium text-white" title={m.description}>
                        {m.description}
                      </span>
                      <span className="text-xs text-white/45">
                        {m.isDebit ? "Gasto" : "Ingreso"}
                        {original && <span className="ml-2 text-amber-200/80">{original}</span>}
                        {!m.balanceOk && <span className="ml-2 text-rose-200">no cuadra con el saldo</span>}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[status.tone]}`}>{status.label}</span>
                    </td>
                    <td className={`whitespace-nowrap py-3 pr-4 text-right font-semibold tabular-nums ${m.isDebit ? "text-rose-200" : "text-emerald-200"}`}>
                      {m.isDebit ? "−" : "+"} {formatMoney(m.amount)}
                    </td>
                    <td className="py-3 pr-1">
                      {m.isDebit && canSelect(m) ? (
                        <select
                          value={categoryIds[i]}
                          onChange={(e) => setCategory(i, e.target.value)}
                          aria-label={`Categoría de: ${m.description}`}
                          disabled={!selected[i] || importing}
                          className={`${selectClass} ${selected[i] && !categoryIds[i] ? "border-amber-300/60" : ""} disabled:opacity-40`}
                        >
                          <option value="" disabled className="bg-slate-900">
                            Elige una
                          </option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id} className="bg-slate-900">
                              {c.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-white/35">{canSelect(m) ? "—" : ""}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard className="p-5 sm:p-6" delay={120}>
        <p className="text-sm text-white/80" aria-live="polite">
          {summary.count === 0
            ? "No hay movimientos marcados."
            : `Vas a importar ${summary.expenses.count} ${summary.expenses.count === 1 ? "gasto" : "gastos"} (${formatMoney(summary.expenses.total)}) y ${summary.incomes.count} ${summary.incomes.count === 1 ? "ingreso" : "ingresos"} (${formatMoney(summary.incomes.total)}).`}
        </p>
        <p className="mt-1 text-xs text-white/50">
          Se guardan como historial: aparecen en tus gráficos y en el calendario con su fecha real, pero no mueven tu saldo.
        </p>

        <div className="mt-4">
          <Switch
            checked={adjustBalance}
            onChange={setAdjustBalance}
            label={`Dejar mi saldo disponible en ${formatMoney(preview.closingBalance)}`}
            description="Es el saldo que tenías en el banco al cierre. Úsalo con el estado de cuenta más reciente; tu ahorro no cambia."
          />
        </div>

        {missing > 0 && (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm text-amber-200">
            <Icon name="alert" className="h-4 w-4 shrink-0" />
            Elige una categoría para {missing === 1 ? "el gasto que falta" : `los ${missing} gastos que faltan`}.
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} disabled={importing} className={ghostButton}>
            Elegir otro PDF
          </button>
          <button
            type="button"
            onClick={() => onImport(buildImportRequest(preview, selected, categoryIds, adjustBalance)).catch(() => {})}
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

export default StatementReview
