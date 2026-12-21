import { formatMoney } from "../../Utils/Format"
import { splitIncome } from "../../Utils/Finance"
import { COLORS } from "../Dashboard/chartTheme"

// Barra deslizable con el % de un ingreso que va a ahorro; el resto va al saldo de gastos.
// total: monto del ingreso (si aún no es válido, solo se muestra el porcentaje).
const SavingsSlider = ({ total, value, onChange }) => {
  const valid = Number.isFinite(total) && total > 0
  const { savings, spendable } = valid ? splitIncome(total, value) : { savings: 0, spendable: 0 }

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <label htmlFor="income-savings" className="text-sm font-medium text-white/80">
          Destinar a ahorro
        </label>
        <span className="text-2xl font-bold tracking-tight text-white">{value} %</span>
      </div>

      <input
        id="income-savings"
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="glass-range"
        style={{ "--pct": `${value}%`, "--range-color": COLORS.savings }}
      />
      <div className="mt-1.5 flex justify-between text-xs text-white/40">
        <span>0 %</span>
        <span>100 %</span>
      </div>

      <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        <span className="transition-[width] duration-200" style={{ width: `${value}%`, backgroundColor: COLORS.savings }} />
        <span className="flex-1" style={{ backgroundColor: COLORS.income }} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
          <p className="flex items-center gap-2 text-xs text-white/60">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS.savings }} />
            Ahorro
          </p>
          <p className="mt-0.5 text-base font-semibold text-white">{valid ? formatMoney(savings) : "—"}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
          <p className="flex items-center gap-2 text-xs text-white/60">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS.income }} />
            Para gastos
          </p>
          <p className="mt-0.5 text-base font-semibold text-white">{valid ? formatMoney(spendable) : "—"}</p>
        </div>
      </div>
    </div>
  )
}

export default SavingsSlider
