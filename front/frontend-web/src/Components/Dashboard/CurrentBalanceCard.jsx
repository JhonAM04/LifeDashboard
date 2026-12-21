import { Link } from "react-router-dom"
import { Paths } from "../../Routes/Route"
import { formatMoney } from "../../Utils/Format"
import Icon from "../Icon"
import { COLORS } from "./chartTheme"
import GlassCard from "./GlassCard"

// Una parte del saldo: ícono con el color que tiene en Finanzas, etiqueta y monto
const Part = ({ icon, color, label, value }) => (
  <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: `${color}66` }}>
      <Icon name={icon} className="h-4.5 w-4.5" />
    </span>
    <div className="min-w-0">
      <p className="text-xs text-white/55">{label}</p>
      <p className="whitespace-nowrap text-base font-semibold text-white">{formatMoney(value)}</p>
    </div>
  </div>
)

// Saldo actual: lo que tienes hoy (disponible + ahorro). No depende del mes, así que no vuelve a 0.00 cuando empieza uno nuevo.
const CurrentBalanceCard = ({ wallet, delay = 0 }) => (
  <GlassCard className="p-5 sm:p-6" delay={delay}>
    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ backgroundColor: `${COLORS.tasksCreated}66` }}>
            <Icon name="wallet" className="h-5 w-5" />
          </span>
          <p className="text-sm font-medium text-white/70">Saldo actual</p>
        </div>
        <p className="mt-4 whitespace-nowrap text-4xl font-bold tracking-tight text-white sm:text-5xl">{formatMoney(wallet.totalBalance)}</p>
        <p className="mt-1.5 text-xs text-white/50">Tu saldo disponible más tu ahorro, a hoy</p>
      </div>

      <div className="w-full lg:max-w-lg">
        <div className="grid gap-3 sm:grid-cols-2">
          <Part icon="wallet" color={COLORS.income} label="Disponible" value={wallet.spendableBalance} />
          <Part icon="lock" color={COLORS.savings} label="Ahorro" value={wallet.savingsBalance} />
        </div>
        <Link to={Paths.Finance} className="mt-3 inline-block text-sm text-white/55 underline-offset-4 hover:text-white hover:underline">
          Ver finanzas
        </Link>
      </div>
    </div>
  </GlassCard>
)

export default CurrentBalanceCard
