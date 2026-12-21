import { formatMoney } from "../../Utils/Format"
import GlassCard from "../Dashboard/GlassCard"
import Icon from "../Icon"

// Saldo de la billetera: etiqueta, monto y una nota de cómo se comporta.
// Con onClick toda la tarjeta es un botón (ej. para ajustar el saldo a mano).
const BalanceCard = ({ label, value, hint, icon, color, delay = 0, onClick, actionLabel }) => {
  const interactive = typeof onClick === "function"
  const interactiveProps = interactive
    ? {
        role: "button",
        tabIndex: 0,
        "aria-label": actionLabel,
        onClick,
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onClick()
          }
        },
      }
    : {}

  return (
    <GlassCard
      className={`group p-5 ${
        interactive
          ? "cursor-pointer outline-none transition hover:border-white/35 hover:bg-white/15 focus-visible:ring-4 focus-visible:ring-white/30"
          : ""
      }`}
      delay={delay}
      {...interactiveProps}
    >
      <div className="flex items-center gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: `${color}66` }}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-white/70">{label}</p>
        {interactive && (
          <span className="ml-auto text-white/40 transition group-hover:text-white">
            <Icon name="edit" className="h-4.5 w-4.5" />
          </span>
        )}
      </div>
      <p className="mt-4 whitespace-nowrap text-3xl font-bold tracking-tight text-white">
        {value == null ? "—" : formatMoney(value)}
      </p>
      <p className="mt-1.5 text-xs text-white/50">{hint}</p>
    </GlassCard>
  )
}

export default BalanceCard
