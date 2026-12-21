import { formatMoney } from "../../Utils/Format"
import Icon from "../Icon"

const iconButton =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/60 transition disabled:cursor-not-allowed disabled:opacity-35"

// creditCards: [{ id, name, creditLine, closingDay, dueDay, currency, balance, available, bankId, bankName }]
// onOpen(card) abre la vista de detalle (qué se gastó con ella, pagar la deuda); onEdit abre el formulario de edición.
const CreditCardsTable = ({ creditCards, onOpen, onEdit, onDelete }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-4xl text-sm">
      <thead>
        <tr className="border-b border-white/15 text-left text-xs text-white/55">
          <th className="py-3 pr-4 font-medium">Tarjeta</th>
          <th className="py-3 pr-4 text-right font-medium">Debes</th>
          <th className="py-3 pr-4 text-right font-medium">Línea disponible</th>
          <th className="py-3 pr-4 font-medium">Cierre</th>
          <th className="py-3 pr-4 font-medium">Pago</th>
          <th className="py-3 pr-1 text-right font-medium">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {creditCards.map((card) => (
          <tr key={card.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
            <td className="max-w-64 py-3.5 pr-4">
              <button
                type="button"
                onClick={() => onOpen(card)}
                className="flex cursor-pointer items-center gap-2 truncate text-left font-medium text-white hover:underline"
                title={`Ver detalle de ${card.name}`}
              >
                <Icon name="creditCard" className="h-4 w-4 shrink-0 text-white/45" />
                <span className="truncate">{card.name}</span>
              </button>
              {card.bankName && (
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-300/25 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-200">
                  <Icon name="bank" className="h-3 w-3" />
                  {card.bankName}
                </span>
              )}
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-right font-semibold tabular-nums text-white">
              {formatMoney(card.balance, card.currency)}
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-right tabular-nums text-white/75">
              {formatMoney(card.available, card.currency)}
              <span className="ml-1.5 text-xs text-white/40">/ {formatMoney(card.creditLine, card.currency)}</span>
            </td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-white/75">Día {card.closingDay}</td>
            <td className="whitespace-nowrap py-3.5 pr-4 text-white/75">Día {card.dueDay}</td>
            <td className="whitespace-nowrap py-3.5 pr-1 text-right">
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(card)}
                  aria-label={`Editar: ${card.name}`}
                  title="Editar tarjeta"
                  className={`${iconButton} hover:bg-white/10 hover:text-white`}
                >
                  <Icon name="edit" className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(card)}
                  aria-label={`Eliminar: ${card.name}`}
                  title="Eliminar tarjeta"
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

export default CreditCardsTable
