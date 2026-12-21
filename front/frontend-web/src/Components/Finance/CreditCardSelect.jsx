import { useState } from "react"
import Field from "../Field"
import Icon from "../Icon"
import CreditCardFormModal from "./CreditCardFormModal"

// Elegir la tarjeta de crédito con la que se paga un gasto o una compra a cuotas (opcional) y crear una nueva desde ahí
// mismo, como los bancos. value es el id de la tarjeta ("" = sin tarjeta). onCreate(values) debe devolver la tarjeta
// creada y lanzar si falla.
const CreditCardSelect = ({ id, label, creditCards, banks, value, onChange, onCreate, onCreateBank }) => {
  const [creating, setCreating] = useState(false)

  return (
    <>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            as="select"
            id={id}
            name="creditCardId"
            label={label}
            hint="Opcional"
            icon="creditCard"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="" className="bg-slate-900">
              Sin tarjeta de crédito
            </option>
            {creditCards.map((card) => (
              <option key={card.id} value={card.id} className="bg-slate-900">
                {card.name}
              </option>
            ))}
          </Field>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          aria-label="Nueva tarjeta de crédito"
          title="Nueva tarjeta de crédito"
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
        >
          <Icon name="plus" className="h-5 w-5" />
        </button>
      </div>

      <CreditCardFormModal
        open={creating}
        banks={banks}
        onCreateBank={onCreateBank}
        onClose={() => setCreating(false)}
        onSubmit={async (values) => {
          const created = await onCreate(values)
          onChange(created.id)
        }}
      />
    </>
  )
}

export default CreditCardSelect
