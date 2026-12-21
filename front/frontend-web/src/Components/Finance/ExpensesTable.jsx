import { formatDate, formatMoney } from "../../Utils/Format"
import { originalAmountText } from "../../Utils/Import"
import { isInstallmentExpense } from "../../Utils/Installments"
import Icon from "../Icon"

const iconButton =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition"

// expenses: [{ id, description, categoryName, expenseDate, grossAmount, calculateIgv, igvAmount }]
const ExpensesTable = ({ expenses, onEdit, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-3xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="py-3 pr-4 font-medium">Descripción</th>
          <th className="py-3 pr-4 font-medium">Categoría</th>
          <th className="py-3 pr-4 font-medium">Fecha</th>
          <th className="py-3 pr-4 text-right font-medium">Monto</th>
          <th className="py-3 pr-4 text-right font-medium">IGV</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {expenses.map((expense) => (
          <tr key={expense.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
            <td className="max-w-64 py-3.5 pr-4 font-medium text-white">
              <span className="block truncate" title={expense.description}>
                {expense.description || "—"}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal">
                {expense.subscriptionId && (
                  <span className="inline-flex items-center gap-1 text-violet-200">
                    <Icon name="repeat" className="h-3 w-3" />
                    {isInstallmentExpense(expense) ? "Cuota" : "Suscripción"}
                  </span>
                )}
                {expense.bankName && (
                  <span className="inline-flex items-center gap-1 text-sky-200">
                    <Icon name="bank" className="h-3 w-3" />
                    {expense.bankName}
                  </span>
                )}
                {expense.creditCardName && (
                  <span className="inline-flex items-center gap-1 text-sky-200">
                    <Icon name="creditCard" className="h-3 w-3" />
                    {expense.creditCardName}
                  </span>
                )}
                {expense.isImported && <span className="text-white/45">Importado</span>}
                {originalAmountText(expense) && <span className="text-amber-200/80">{originalAmountText(expense)}</span>}
              </span>
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 text-xs text-white/75">
                <Icon name="tag" className="h-3 w-3" />
                {expense.categoryName}
              </span>
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-white/75">
              <span className="flex items-center gap-2">
                <Icon name="calendar" className="h-4 w-4 text-white/45" />
                {formatDate(expense.expenseDate)}
              </span>
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-right font-semibold tabular-nums text-white">
              {formatMoney(expense.grossAmount)}
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums text-white/60">
              {expense.calculateIgv ? formatMoney(expense.igvAmount) : "—"}
            </td>
            <td className="whitespace-nowrap py-3.5 pr-1 text-right">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  aria-label={`Editar: ${expense.description}`}
                  title="Editar gasto"
                  className={`${iconButton} hover:bg-white/10 hover:text-white`}
                >
                  <Icon name="edit" className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(expense)}
                  aria-label={`Eliminar: ${expense.description}`}
                  title="Eliminar gasto"
                  className={`${iconButton} hover:bg-rose-500/20 hover:text-rose-200`}
                >
                  <Icon name="trash" className="h-4.5 w-4.5" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

export default ExpensesTable
