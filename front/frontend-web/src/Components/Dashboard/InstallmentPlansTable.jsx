import { Link } from "react-router-dom"
import { Paths } from "../../Routes/Route"
import { formatMoney } from "../../Utils/Format"
import Icon from "../Icon"
import GlassCard from "./GlassCard"

// Avance de cada compra a cuotas activa o pausada, con tarjeta o sin ella. plans viene de
// Utils/CreditCardInsights.activeInstallmentPlans (son Subscription, ya con remainingInterest calculado por el servidor).
const InstallmentPlansTable = ({ plans, limit = 8, className, delay }) => {
  const rows = plans.slice(0, limit)
  const hidden = plans.length - rows.length

  return (
    <GlassCard className={`p-5 sm:p-6 ${className ?? ""}`} delay={delay}>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">Progreso de tus cuotas</h3>
          <p className="mt-0.5 text-sm text-white/55">
            {plans.length === 0 ? "No tienes compras a cuotas activas" : `${plans.length} ${plans.length === 1 ? "compra" : "compras"} a cuotas`}
          </p>
        </div>
        <Link
          to={Paths.Finance}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-white/65 transition hover:bg-white/10 hover:text-white"
        >
          Ir a finanzas
          <Icon name="chevronRight" className="h-4 w-4" />
        </Link>
      </header>

      {plans.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white/60">
            <Icon name="receipt" className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm text-white/55">Cuando compres o importes algo a cuotas verás aquí su avance.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-xl text-sm">
              <thead>
                <tr className="border-b border-white/15 text-left text-xs text-white/55">
                  <th className="py-2.5 pr-4 font-medium">Compra</th>
                  <th className="py-2.5 pr-4 font-medium">Tarjeta</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Cuotas</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Cuota</th>
                  <th className="py-2.5 text-right font-medium">Interés pendiente</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((plan) => (
                  <tr key={plan.id} className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">
                    <td className="max-w-56 py-3 pr-4 font-medium text-white">
                      <span className="block truncate" title={plan.description}>
                        {plan.description}
                      </span>
                      {plan.status === "paused" && (
                        <span className="mt-1 inline-block rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] text-white/55">
                          Pausada
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-white/60">{plan.creditCardName ?? "—"}</td>
                    <td className="py-3 pr-4 text-right text-white/80 tabular-nums">
                      {plan.installmentsDone}/{plan.totalInstallments}
                    </td>
                    <td className="py-3 pr-4 text-right text-white/80 tabular-nums">{formatMoney(plan.grossAmount)}</td>
                    <td className="py-3 text-right text-white/80 tabular-nums">
                      {plan.remainingInterest == null ? "—" : formatMoney(plan.remainingInterest)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hidden > 0 && (
            <p className="mt-3 text-center text-xs text-white/45">
              y {hidden} {hidden === 1 ? "compra más" : "compras más"} en{" "}
              <Link to={Paths.Finance} className="underline-offset-4 hover:text-white hover:underline">
                Finanzas
              </Link>
            </p>
          )}
        </>
      )}
    </GlassCard>
  )
}

export default InstallmentPlansTable
