import { Link } from "react-router-dom"
import BankChart from "../Components/Dashboard/BankChart"
import { COLORS } from "../Components/Dashboard/chartTheme"
import CreditCardsOverview from "../Components/Dashboard/CreditCardsOverview"
import CreditCardSpendChart from "../Components/Dashboard/CreditCardSpendChart"
import CurrentBalanceCard from "../Components/Dashboard/CurrentBalanceCard"
import ExpenseBreakdownChart from "../Components/Dashboard/ExpenseBreakdownChart"
import GlassCard from "../Components/Dashboard/GlassCard"
import IncomeExpenseChart from "../Components/Dashboard/IncomeExpenseChart"
import InstallmentPlansTable from "../Components/Dashboard/InstallmentPlansTable"
import PendingTasksTable from "../Components/Dashboard/PendingTasksTable"
import SavingsTrendChart from "../Components/Dashboard/SavingsTrendChart"
import SpendingPaceChart from "../Components/Dashboard/SpendingPaceChart"
import StatCard from "../Components/Dashboard/StatCard"
import TasksMonthlyChart from "../Components/Dashboard/TasksMonthlyChart"
import TasksStatusDonut from "../Components/Dashboard/TasksStatusDonut"
import BalanceCard from "../Components/Finance/BalanceCard"
import useBankBreakdown from "../Hooks/UseBankBreakdown"
import useDashboard from "../Hooks/UseDashboard"
import useProfile from "../Hooks/UseProfile"
import { Paths } from "../Routes/Route"
import { getUser } from "../Utils/Auth"
import { activeInstallmentPlans, creditCardOverview, creditCardSpendRows } from "../Utils/CreditCardInsights"
import { monthName, monthShort, previousMonth } from "../Utils/Dashboard"
import { formatMoney } from "../Utils/Format"

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1)

const DashboardSkeleton = () => (
  <div className="space-y-6" aria-busy="true">
    <div className="h-40 animate-pulse rounded-3xl border border-white/10 bg-white/10 lg:h-36" />
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-36 animate-pulse rounded-3xl border border-white/10 bg-white/10" />
      ))}
    </div>
    <div className="grid gap-5 lg:grid-cols-12">
      {[7, 5, 7, 5].map((span, i) => (
        <div
          key={i}
          className={`h-80 animate-pulse rounded-3xl border border-white/10 bg-white/10 ${span === 7 ? "lg:col-span-7" : "lg:col-span-5"}`}
        />
      ))}
    </div>
  </div>
)

// Ocupa el lugar de una sección cuyos datos no se pudieron cargar
const Unavailable = ({ title, className }) => (
  <GlassCard className={`p-5 sm:p-6 ${className ?? ""}`}>
    <h3 className="text-base font-semibold text-white">{title}</h3>
    <p className="mt-2 text-sm text-white/55">No se pudo cargar esta sección. Recarga la página para intentarlo de nuevo.</p>
  </GlassCard>
)

const HomeView = () => {
  const { loading, data, today, version } = useDashboard()
  const bank = useBankBreakdown(version)
  const { profile } = useProfile()
  const firstName = (profile?.fullName || getUser()?.fullName)?.split(" ")[0]

  const header = (subtitle) => (
    <header className="animate-rise motion-reduce:animate-none">
      <p className="text-sm text-white/55">{subtitle}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{firstName ? `Hola, ${firstName}` : "Hola"}</h1>
    </header>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        {header("Cargando tu resumen...")}
        <DashboardSkeleton />
      </div>
    )
  }

  const { summary, pace, categories, finance, savings, tasksByMonth, taskStatus, tasks, installments, wallet, creditCards, subscriptions } = data

  const todayMonth = Number(today.slice(5, 7))
  const todayDay = Number(today.slice(8, 10))
  const monthLabel = capitalize(monthName(todayMonth))
  const previousShort = monthShort(previousMonth(todayMonth)).toLowerCase()
  const comparison = `vs. ${previousShort} (mismo día)`
  const period = `Últimos 6 meses · ${monthName(todayMonth)} al día ${summary?.day ?? todayDay}`

  const income = finance?.map((m) => m.income) ?? []
  const expenses = finance?.map((m) => m.expenses) ?? []
  const completed = tasksByMonth?.map((m) => m.completed) ?? []

  const cardOverview = creditCards ? creditCardOverview(creditCards, subscriptions ?? [], bank.data?.banks) : []
  const cardSpendRows = bank.data ? creditCardSpendRows(bank.data.banks) : []
  const installmentPlans = subscriptions ? activeInstallmentPlans(subscriptions) : []

  return (
    <div className="space-y-6">
      {header(`Resumen de ${monthName(todayMonth)} de ${today.slice(0, 4)}`)}

      {/* Saldo actual: disponible + ahorro, sin depender del mes */}
      {wallet ? <CurrentBalanceCard wallet={wallet} delay={0} /> : <Unavailable title="Saldo actual" />}

      {/* Indicadores del mes, cada uno contra el mismo tramo del mes anterior */}
      {summary ? (
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Balance del mes"
            icon="wallet"
            color={COLORS.savings}
            value={formatMoney(summary.balance.current)}
            delta={summary.balance.changePercent}
            deltaLabel={comparison}
            trend={income.map((v, i) => v - expenses[i])}
            delay={60}
          />
          <StatCard
            label="Ingresos"
            icon="trendUp"
            color={COLORS.income}
            value={formatMoney(summary.income.current)}
            delta={summary.income.changePercent}
            deltaLabel={comparison}
            trend={income}
            delay={120}
          />
          <StatCard
            label="Gastos"
            icon="receipt"
            color={COLORS.expense}
            value={formatMoney(summary.expenses.current)}
            delta={summary.expenses.changePercent}
            deltaLabel={comparison}
            upIsGood={false}
            trend={expenses}
            delay={180}
          />
          <StatCard
            label="Tareas completadas"
            icon="check"
            color={COLORS.tasksDone}
            value={String(summary.tasksCompleted.current)}
            delta={summary.tasksCompleted.changePercent}
            deltaLabel={comparison}
            trend={completed}
            delay={240}
          />
        </section>
      ) : (
        <Unavailable title="Indicadores del mes" />
      )}

      {/* Tarjetas de crédito: solo aparece si el usuario tiene alguna */}
      {cardOverview.length > 0 && (
        <section aria-label="Tus tarjetas de crédito" className="grid gap-5 lg:grid-cols-12">
          <CreditCardsOverview
            cards={cardOverview}
            subtitle={`${cardOverview.length} ${cardOverview.length === 1 ? "tarjeta" : "tarjetas"}`}
            className="lg:col-span-12"
            delay={270}
          />
          <CreditCardSpendChart
            rows={cardSpendRows}
            months={bank.months}
            onMonths={bank.setMonths}
            className="lg:col-span-12"
            delay={300}
          />
        </section>
      )}

      {/* Compras a cuotas: solo aparece si hay alguna activa o pausada */}
      {(installments?.activePlans > 0 || installmentPlans.length > 0) && (
        <section aria-label="Tus cuotas" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">Tus cuotas</h2>
            <Link to={Paths.Finance} className="text-sm text-white/55 underline-offset-4 hover:text-white hover:underline">
              Ver detalle
            </Link>
          </div>
          {installments && installments.activePlans > 0 && (
            <div className="grid gap-5 sm:grid-cols-3">
              <BalanceCard
                label="Deuda en cuotas"
                icon="receipt"
                color={COLORS.expense}
                value={installments.remainingDebt}
                hint={`${installments.activePlans} ${installments.activePlans === 1 ? "compra activa" : "compras activas"}`}
                delay={60}
              />
              <BalanceCard
                label="Pagas este mes"
                icon="calendar"
                color={COLORS.tasksCreated}
                value={installments.monthTotal}
                hint={installments.monthPending > 0 ? `Te falta pagar ${formatMoney(installments.monthPending)}` : "Ya pagaste todas las de este mes"}
                delay={120}
              />
              <BalanceCard
                label="Intereses por pagar"
                icon="trendUp"
                color={COLORS.savings}
                value={installments.remainingInterest}
                hint={installments.remainingInterest == null ? "Falta el precio al contado" : "Dentro de lo que te falta pagar"}
                delay={180}
              />
            </div>
          )}
          {installmentPlans.length > 0 && <InstallmentPlansTable plans={installmentPlans} delay={240} />}
        </section>
      )}

      {/* Finanzas */}
      <section className="grid gap-5 lg:grid-cols-12">
        {pace ? (
          <SpendingPaceChart
            data={pace.points}
            total={pace.currentTotal}
            changePercent={pace.changePercent}
            currentLabel={capitalize(monthName(pace.month))}
            previousLabel={capitalize(monthName(previousMonth(pace.month)))}
            className="lg:col-span-7"
            delay={300}
          />
        ) : (
          <Unavailable title="Gasto acumulado del mes" className="lg:col-span-7" />
        )}

        {categories ? (
          <ExpenseBreakdownChart
            data={categories.categories}
            subtitle={monthLabel}
            changePercent={categories.changePercent}
            comparisonLabel={comparison}
            className="lg:col-span-5"
            delay={360}
          />
        ) : (
          <Unavailable title="Gastos por categoría" className="lg:col-span-5" />
        )}

        {finance ? (
          <IncomeExpenseChart
            data={finance.slice(-6).map((m) => ({ month: monthShort(m.month), income: m.income, expense: m.expenses }))}
            subtitle={period}
            className="lg:col-span-7"
            delay={420}
          />
        ) : (
          <Unavailable title="Ingresos vs. gastos" className="lg:col-span-7" />
        )}

        {savings ? (
          <SavingsTrendChart
            data={savings.map((m) => ({ month: monthShort(m.month), saved: m.saved, total: m.total }))}
            className="lg:col-span-5"
            delay={480}
          />
        ) : (
          <Unavailable title="Ahorro acumulado" className="lg:col-span-5" />
        )}

        {bank.data || !bank.failed ? (
          <BankChart data={bank.data} months={bank.months} onMonths={bank.setMonths} className="lg:col-span-12" delay={510} />
        ) : (
          <Unavailable title="Gastos e ingresos por banco" className="lg:col-span-12" />
        )}
      </section>

      {/* Tareas */}
      <section className="grid gap-5 lg:grid-cols-12">
        {tasksByMonth ? (
          <TasksMonthlyChart
            data={tasksByMonth.slice(-6).map((m) => ({ month: monthShort(m.month), created: m.created, completed: m.completed }))}
            subtitle={period}
            className="lg:col-span-7"
            delay={540}
          />
        ) : (
          <Unavailable title="Tareas por mes" className="lg:col-span-7" />
        )}

        {taskStatus ? (
          <TasksStatusDonut
            data={[
              { key: "done", name: "Completadas", value: taskStatus.completed },
              { key: "pending", name: "Pendientes", value: taskStatus.pending },
              { key: "overdue", name: "Vencidas", value: taskStatus.overdue },
            ]}
            subtitle={monthLabel}
            className="lg:col-span-5"
            delay={600}
          />
        ) : (
          <Unavailable title="Estado de las tareas" className="lg:col-span-5" />
        )}

        {tasks ? (
          <PendingTasksTable tasks={tasks.filter((t) => !t.isCompleted)} today={today} className="lg:col-span-12" delay={660} />
        ) : (
          <Unavailable title="Tareas pendientes" className="lg:col-span-12" />
        )}
      </section>
    </div>
  )
}

export default HomeView
