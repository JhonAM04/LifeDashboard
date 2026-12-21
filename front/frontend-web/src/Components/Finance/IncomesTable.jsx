import { formatDate, formatMoney } from "../../Utils/Format"
import { originalAmountText } from "../../Utils/Import"
import Icon from "../Icon"

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"

// Recibido, programado (fecha futura) o por confirmar (llegó la fecha y falta repartirlo).
const getStatus = (income, today) => {
  if (income.isReceived) return "received"
  return income.incomeDate <= today ? "due" : "scheduled"
}

const StatusCell = ({ status }) => {
  if (status === "received") {
    return (
      <span className={`${pill} border-emerald-300/30 bg-emerald-500/15 text-emerald-200`}>
        <Icon name="check" className="h-3.5 w-3.5" />
        Recibido
      </span>
    )
  }
  if (status === "due") {
    return (
      <span className={`${pill} border-amber-300/30 bg-amber-500/15 text-amber-200`}>
        <Icon name="bell" className="h-3.5 w-3.5" />
        Por confirmar
      </span>
    )
  }
  return (
    <span className={`${pill} border-white/20 bg-white/5 text-white/70`}>
      <Icon name="clock" className="h-3.5 w-3.5" />
      Programado
    </span>
  )
}

// incomes: [{ id, description, totalAmount, savingsPercentage, savingsAmount, spendableAmount, incomeDate, isReceived }]
const IncomesTable = ({ incomes, today, onConfirm, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-4xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="py-3 pr-4 font-medium">Descripción</th>
          <th className="py-3 pr-4 font-medium">Fecha</th>
          <th className="py-3 pr-4 text-right font-medium">Total</th>
          <th className="py-3 pr-4 text-right font-medium">Ahorro</th>
          <th className="py-3 pr-4 text-right font-medium">Para gastos</th>
          <th className="py-3 pr-4 font-medium">Estado</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {incomes.map((income) => {
          const status = getStatus(income, today)
          return (
            <tr key={income.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
              <td className="max-w-64 py-3.5 pr-4 font-medium text-white">
                <span className="block truncate" title={income.description}>
                  {income.description}
                </span>
                {(income.bankName || income.isImported || originalAmountText(income)) && (
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal">
                    {income.bankName && (
                      <span className="inline-flex items-center gap-1 text-sky-200">
                        <Icon name="bank" className="h-3 w-3" />
                        {income.bankName}
                      </span>
                    )}
                    {income.isImported && <span className="text-white/45">Importado</span>}
                    {originalAmountText(income) && <span className="text-amber-200/80">{originalAmountText(income)}</span>}
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-white/75">
                <span className="flex items-center gap-2">
                  <Icon name="calendar" className="h-4 w-4 text-white/45" />
                  {formatDate(income.incomeDate)}
                </span>
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right font-semibold tabular-nums text-white">
                {formatMoney(income.totalAmount)}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums text-white/75">
                {income.isReceived ? (
                  <>
                    {formatMoney(income.savingsAmount)}
                    <span className="ml-1.5 text-xs text-white/40">{income.savingsPercentage} %</span>
                  </>
                ) : (
                  "—"
                )}
              </td>
              <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums text-white/75">
                {income.isReceived ? formatMoney(income.spendableAmount) : "—"}
              </td>
              <td className="py-3.5 pr-4">
                <StatusCell status={status} />
              </td>
              <td className="whitespace-nowrap py-3.5 pr-1 text-right">
                <div className="inline-flex items-center gap-1">
                  {status === "due" && (
                    <button
                      type="button"
                      onClick={() => onConfirm(income)}
                      className="mr-1 cursor-pointer rounded-lg bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
                    >
                      Confirmar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(income)}
                    aria-label={`Eliminar: ${income.description}`}
                    title="Eliminar ingreso"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <Icon name="trash" className="h-4.5 w-4.5" />
                  </button>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  </div>
)

export default IncomesTable
