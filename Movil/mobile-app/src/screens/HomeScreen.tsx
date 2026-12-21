import { useEffect, useRef } from "react"
import { RefreshControl, StyleSheet, View } from "react-native"
import { useIsFocused } from "@react-navigation/native"
import BalanceCard from "../components/finance/BalanceCard"
import CurrentBalanceCard from "../components/finance/CurrentBalanceCard"
import GlassCard from "../components/GlassCard"
import Screen from "../components/Screen"
import Skeleton from "../components/Skeleton"
import StatCard from "../components/StatCard"
import useBankBreakdownState from "../state/useBankBreakdownState"
import useDashboardState from "../state/useDashboardState"
import useProfileState from "../state/useProfileState"
import { getUser } from "../Utils/Auth"
import { activeInstallmentPlans, creditCardOverview, creditCardSpendRows } from "../Utils/CreditCardInsights"
import { monthName } from "../Utils/Dashboard"
import { on } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../Utils/Finance"
import { formatMoney } from "../Utils/Format"
import { chartColors, colors, fontSize } from "../theme"
import {
  BankBreakdownCard,
  comparisonText,
  CreditCardsOverviewCard,
  CreditCardSpendCard,
  ExpenseBreakdownCard,
  IncomeExpenseCard,
  InstallmentPlansCard,
  PendingTasksCard,
  SavingsTrendCard,
  SpendingPaceCard,
  TasksMonthlyCard,
  TasksStatusCard,
} from "./HomeCards"
import Text from "../components/AppText"

// Lugar de una sección cuyos datos no se pudieron cargar: las demás se muestran igual.
const Unavailable = ({ title }: { title: string }) => (
  <GlassCard padding={18}>
    <Text style={styles.cardTitle}>{title}</Text>
    <Text style={styles.cardNote}>No se pudo cargar esta sección. Tira hacia abajo para intentarlo de nuevo.</Text>
  </GlassCard>
)

// Resumen del mes con datos reales. Todo va en una sola columna, de arriba abajo.
const HomeScreen = () => {
  const { profile } = useProfileState()
  const { loading, refreshing, data, today, reload, version } = useDashboardState()
  const bank = useBankBreakdownState(version)

  // Las tareas y las finanzas cambian en otras pestañas: al volver a Inicio se piden de nuevo los datos.
  const focused = useIsFocused()
  const visited = useRef(false)
  useEffect(() => {
    if (!focused) return
    if (!visited.current) {
      visited.current = true
      return
    }
    reload()
  }, [focused, reload])

  // Un ingreso se confirmó desde el aviso de la raíz (puede pasar con Inicio a la vista)
  useEffect(() => on(FINANCE_UPDATED_EVENT, reload), [reload])

  const firstName = (profile?.fullName || getUser()?.fullName)?.split(" ")[0]
  const todayMonth = Number(today?.slice(5, 7))
  const todayDay = Number(today?.slice(8, 10))

  const header = (subtitle: string) => (
    <View>
      <Text style={styles.eyebrow}>{subtitle}</Text>
      <Text style={styles.title}>{firstName ? `Hola, ${firstName}` : "Hola"}</Text>
    </View>
  )

  if (loading || !data) {
    return (
      <Screen>
        {header("Cargando tu resumen...")}
        {[190, 130, 130, 130, 130, 280].map((height, i) => (
          <Skeleton key={i} height={height} />
        ))}
      </Screen>
    )
  }

  const { summary, pace, categories, finance, savings, tasksByMonth, taskStatus, tasks, installments, wallet, creditCards, subscriptions } = data

  const income = finance?.map((m) => m.income) ?? []
  const expenses = finance?.map((m) => m.expenses) ?? []
  const completed = tasksByMonth?.map((m) => m.completed) ?? []
  const comparison = comparisonText(todayMonth)

  const cardOverview = creditCards ? creditCardOverview(creditCards, subscriptions ?? [], bank.data?.banks) : []
  const cardSpendRows = bank.data ? creditCardSpendRows(bank.data.banks) : []
  const installmentPlans = subscriptions ? activeInstallmentPlans(subscriptions) : []

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={colors.text} />}>
      {header(`Resumen de ${monthName(todayMonth)} de ${today.slice(0, 4)}`)}

      {/* Saldo actual: disponible + ahorro, sin depender del mes */}
      {wallet ? <CurrentBalanceCard wallet={wallet} /> : <Unavailable title="Saldo actual" />}

      {/* Indicadores del mes, cada uno contra el mismo tramo del mes anterior */}
      {summary ? (
        <>
          <StatCard
            label="Balance del mes"
            icon="wallet"
            color={chartColors.savings}
            value={formatMoney(summary.balance.current)}
            delta={summary.balance.changePercent}
            deltaLabel={comparison}
            trend={income.map((v, i) => v - expenses[i])}
          />
          <StatCard
            label="Ingresos"
            icon="trendUp"
            color={chartColors.income}
            value={formatMoney(summary.income.current)}
            delta={summary.income.changePercent}
            deltaLabel={comparison}
            trend={income}
          />
          <StatCard
            label="Gastos"
            icon="receipt"
            color={chartColors.expense}
            value={formatMoney(summary.expenses.current)}
            delta={summary.expenses.changePercent}
            deltaLabel={comparison}
            upIsGood={false}
            trend={expenses}
          />
          <StatCard
            label="Tareas completadas"
            icon="check"
            color={chartColors.tasksDone}
            value={String(summary.tasksCompleted.current)}
            delta={summary.tasksCompleted.changePercent}
            deltaLabel={comparison}
            trend={completed}
          />
        </>
      ) : (
        <Unavailable title="Indicadores del mes" />
      )}

      {/* Tarjetas de crédito: solo aparece si el usuario tiene alguna */}
      {cardOverview.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Tus tarjetas de crédito</Text>
          <CreditCardsOverviewCard cards={cardOverview} />
          <CreditCardSpendCard rows={cardSpendRows} months={bank.months} onMonths={bank.setMonths} />
        </>
      )}

      {/* Compras a cuotas: solo aparece si hay alguna activa o pausada */}
      {((!!installments && installments.activePlans > 0) || installmentPlans.length > 0) && (
        <>
          <Text style={styles.sectionTitle}>Tus cuotas</Text>
          {!!installments && installments.activePlans > 0 && (
            <>
              <BalanceCard
                label="Deuda en cuotas"
                icon="receipt"
                color={chartColors.expense}
                value={installments.remainingDebt}
                hint={`${installments.activePlans} ${installments.activePlans === 1 ? "compra activa" : "compras activas"}`}
              />
              <BalanceCard
                label="Pagas este mes"
                icon="calendar"
                color={chartColors.tasksCreated}
                value={installments.monthTotal}
                hint={installments.monthPending > 0 ? `Te falta pagar ${formatMoney(installments.monthPending)}` : "Ya pagaste todas las de este mes"}
              />
              <BalanceCard
                label="Intereses por pagar"
                icon="trendUp"
                color={chartColors.savings}
                value={installments.remainingInterest}
                hint={installments.remainingInterest == null ? "Falta el precio al contado" : "Dentro de lo que te falta pagar"}
              />
            </>
          )}
          {installmentPlans.length > 0 && <InstallmentPlansCard plans={installmentPlans} />}
        </>
      )}

      {/* Finanzas */}
      {pace ? <SpendingPaceCard pace={pace} /> : <Unavailable title="Gasto acumulado del mes" />}
      {categories ? <ExpenseBreakdownCard categories={categories} /> : <Unavailable title="Gastos por categoría" />}
      {finance ? <IncomeExpenseCard finance={finance} month={todayMonth} day={summary?.day ?? todayDay} /> : <Unavailable title="Ingresos vs. gastos" />}
      {savings ? <SavingsTrendCard savings={savings} /> : <Unavailable title="Ahorro acumulado" />}
      {bank.data || !bank.failed ? <BankBreakdownCard bank={bank} /> : <Unavailable title="Gastos e ingresos por banco" />}

      {/* Tareas */}
      {tasksByMonth ? <TasksMonthlyCard tasks={tasksByMonth} month={todayMonth} day={summary?.day ?? todayDay} /> : <Unavailable title="Tareas por mes" />}
      {taskStatus ? <TasksStatusCard status={taskStatus} /> : <Unavailable title="Estado de las tareas" />}
      {tasks ? <PendingTasksCard tasks={tasks.filter((t) => !t.isCompleted)} today={today} /> : <Unavailable title="Tareas pendientes" />}
    </Screen>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700", marginTop: 4 },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  cardNote: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 6, lineHeight: 19 },
})

export default HomeScreen
