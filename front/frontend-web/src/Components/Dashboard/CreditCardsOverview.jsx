import { useEffect, useState } from "react"
import { formatCompactCurrency, formatMoney } from "../../Utils/Format"
import ChartCard from "./ChartCard"
import { COLORS, lighten, STATUS } from "./chartTheme"

const WARNING_AT = 70
const CRITICAL_AT = 90

// El color de la barra indica cuánta línea de crédito ya está usada.
const usageColor = (pct) => (pct >= CRITICAL_AT ? STATUS.critical : pct >= WARNING_AT ? STATUS.warning : COLORS.savings)

// Deuda, interés pendiente y avance de cuotas de cada tarjeta, y cuánto de su línea ya está usada.
// cards viene de Utils/CreditCardInsights.creditCardOverview.
const CreditCardsOverview = ({ cards, subtitle, className, delay }) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <ChartCard
      title="Tus tarjetas de crédito"
      subtitle={subtitle}
      table={{
        columns: [
          { key: "name", label: "Tarjeta" },
          { key: "balance", label: "Deuda", align: "right", format: formatMoney },
          { key: "usagePercent", label: "Línea usada", align: "right", format: (v) => `${v} %` },
          { key: "remainingInterest", label: "Interés pendiente", align: "right", format: (v) => (v == null ? "—" : formatMoney(v)) },
        ],
        rows: cards,
      }}
      empty={cards.length === 0}
      emptyText="Crea o importa una tarjeta de crédito para ver aquí su deuda, sus cuotas y cuánto usas de tu línea."
      className={className}
      delay={delay}
    >
      <ul className="flex flex-col gap-5">
        {cards.map((card) => {
          const color = usageColor(card.usagePercent)
          return (
            <li key={card.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="flex min-w-0 items-center gap-2 truncate text-white/90">
                  {card.name}
                  {card.mostUsed && (
                    <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white/70">
                      La que más usas
                    </span>
                  )}
                </p>
                <p className="shrink-0 font-semibold text-white">{card.usagePercent} %</p>
              </div>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full"
                style={{ backgroundColor: `${color}33` }}
                role="progressbar"
                aria-label={`${card.name}: ${card.usagePercent} % de la línea de crédito usada`}
                aria-valuenow={card.usagePercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-out"
                  style={{
                    width: mounted ? `${Math.min(card.usagePercent, 100)}%` : "0%",
                    background: `linear-gradient(90deg, ${color}, ${lighten(color, 0.3)})`,
                  }}
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/55">
                <span>
                  Deuda: {formatMoney(card.balance)} de {formatMoney(card.creditLine)}
                </span>
                {card.activePlans > 0 && (
                  <span>
                    Cuotas: {card.installmentsDone}/{card.installmentsTotal}
                  </span>
                )}
                {card.remainingInterest != null && <span>Interés pendiente: {formatMoney(card.remainingInterest)}</span>}
                {card.monthSpend > 0 && <span>Este periodo: {formatCompactCurrency(card.monthSpend)}</span>}
              </div>
            </li>
          )
        })}
      </ul>
    </ChartCard>
  )
}

export default CreditCardsOverview
