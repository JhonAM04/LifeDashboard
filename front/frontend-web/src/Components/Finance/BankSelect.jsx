import { useState } from "react"
import Field from "../Field"
import Icon from "../Icon"
import BankFormModal from "./BankFormModal"

// Elegir el banco de un gasto o un ingreso (opcional) y crear uno nuevo desde ahí mismo, como las categorías.
// value es el id del banco ("" = sin banco). onCreate(name) debe devolver el banco creado y lanzar si falla.
const BankSelect = ({ id, label, banks, value, onChange, onCreate }) => {
  const [creating, setCreating] = useState(false)

  return (
    <>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            as="select"
            id={id}
            name="bankId"
            label={label}
            hint="Opcional"
            icon="bank"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="" className="bg-slate-900">
              Sin banco
            </option>
            {banks.map((bank) => (
              <option key={bank.id} value={bank.id} className="bg-slate-900">
                {bank.name}
              </option>
            ))}
          </Field>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          aria-label="Nuevo banco"
          title="Nuevo banco"
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
        >
          <Icon name="plus" className="h-5 w-5" />
        </button>
      </div>

      <BankFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onSubmit={async (name) => {
          const created = await onCreate(name)
          onChange(created.id)
        }}
      />
    </>
  )
}

export default BankSelect
