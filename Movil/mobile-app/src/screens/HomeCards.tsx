import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { useNavigation } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { lighten } from "../charts/scale"
import ChartCard from "../charts/ChartCard"
import DonutChart from "../charts/DonutChart"
import GroupedBarChart from "../charts/GroupedBarChart"
import HorizontalBars from "../charts/HorizontalBars"
import LineAreaChart, { Row } from "../charts/LineAreaChart"
import { useProgress } from "../charts/useProgress"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Segmented from "../components/Segmented"
import { monthName, monthShort, previousMonth } from "../Utils/Dashboard"
import { formatCompactCurrency, formatDate, formatDelta, formatMoney } from "../Utils/Format"
import { chartColors, colors, fontSize } from "../theme"
import type {
  BankBreakdownState,
  CategoriesData,
  CreditCardOverview,
  CreditCardSpendRow,
  MonthlyFinance,
  MonthlyTasks,
  Pace,
  SavingsPoint,
  Subscription,
  Task,
  TaskStatus,
} from "../types/api"
import Text from "../components/AppText"

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// "vs. sep (mismo día)": contra el mismo tramo del mes anterior
export const comparisonText = (month: number) => `vs. ${monthShort(previousMonth(month)).toLowerCase()} (mismo día)`

// --- Gasto acumulado del mes contra el anterior ---

export const SpendingPaceCard = ({ pace }: { pace: Pace }) => {
  const currentLabel = capitalize(monthName(pace.month))
  const previousLabel = capitalize(monthName(previousMonth(pace.month)))
  const empty = pace.currentTotal === 0 && !pace.points.some((p) => (p.previous ?? 0) > 0)
  const comparison =
    pace.changePercent !== null ? ` · ${formatDelta(pace.changePercent)} vs. ${previousLabel.toLowerCase()} al día ${pace.day}` : ""
  const money = (v: unknown) => (typeof v === "number" ? formatMoney(v) : "—")

  return (
    <ChartCard
      title="Gasto acumulado del mes"
      subtitle={`${formatMoney(pace.currentTotal)}${comparison}`}
      legend={[
        { label: currentLabel, color: chartColors.expense, shape: "line" },
        { label: previousLabel, color: chartColors.reference, shape: "line" },
      ]}
      table={{
        columns: [
          { key: "day", label: "Día" },
          { key: "current", label: currentLabel, align: "right", format: money },
          { key: "previous", label: previousLabel, align: "right", format: money },
        ],
        rows: pace.points,
      }}
      empty={empty}
      emptyText="Cuando registres gastos verás aquí cómo avanza tu mes frente al anterior."
    >
      <LineAreaChart
        data={pace.points as unknown as Row[]}
        series={[
          { key: "previous", label: previousLabel, color: chartColors.reference },
          { key: "current", label: currentLabel, color: chartColors.expense, area: true, endDot: true },
        ]}
        xLabel={(row) => String(row.day)}
        xTicks={[1, 5, 10, 15, 20, 25, 30].map((day) => day - 1)}
        formatAxis={formatCompactCurrency}
        formatValue={formatMoney}
        tooltipTitle={(row) => `Día ${row.day}`}
      />
    </ChartCard>
  )
}

// --- Gastos por categoría ---

export const ExpenseBreakdownCard = ({ categories }: { categories: CategoriesData }) => {
  const label = capitalize(monthName(categories.month))
  const comparison = categories.changePercent !== null ? ` · ${formatDelta(categories.changePercent)} ${comparisonText(categories.month)}` : ""
  const rows = [...categories.categories]
    .sort((a, b) => b.amount - a.amount)
    .map((c) => ({ key: c.categoryId, label: c.name, value: c.amount, share: c.percentage }))

  return (
    <ChartCard
      title="Gastos por categoría"
      subtitle={`${label} · ${formatMoney(categories.total)}${comparison}`}
      table={{
        columns: [
          { key: "label", label: "Categoría" },
          { key: "value", label: "Monto", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "share", label: "% del total", align: "right", format: (v: unknown) => `${(v as number).toFixed(1).replace(".", ",")} %` },
        ],
        rows,
      }}
      empty={categories.total === 0}
      emptyText="Aún no tienes gastos este mes. Cuando los registres verás en qué categorías se van."
    >
      <HorizontalBars rows={rows} color={chartColors.expense} formatValue={formatMoney} />
    </ChartCard>
  )
}

// --- Ingresos vs. gastos ---

export const IncomeExpenseCard = ({ finance, month, day }: { finance: MonthlyFinance[]; month: number; day: number }) => {
  const groups = finance.slice(-6).map((m) => ({ label: monthShort(m.month), values: [m.income, m.expenses] }))
  const empty = groups.every((g) => g.values[0] === 0 && g.values[1] === 0)

  return (
    <ChartCard
      title="Ingresos vs. gastos"
      subtitle={`Últimos 6 meses · ${monthName(month)} al día ${day}`}
      legend={[
        { label: "Ingresos", color: chartColors.income },
        { label: "Gastos", color: chartColors.expense },
      ]}
      table={{
        columns: [
          { key: "label", label: "Mes" },
          { key: "income", label: "Ingresos", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "expense", label: "Gastos", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "balance", label: "Balance", align: "right", format: (v: unknown) => formatMoney(v as number) },
        ],
        rows: groups.map((g) => ({ label: g.label, income: g.values[0], expense: g.values[1], balance: g.values[0] - g.values[1] })),
      }}
      empty={empty}
      emptyText="Registra ingresos y gastos para comparar tus últimos meses."
    >
      <GroupedBarChart
        groups={groups}
        series={[
          { label: "Ingresos", color: chartColors.income },
          { label: "Gastos", color: chartColors.expense },
        ]}
        formatAxis={formatCompactCurrency}
        formatValue={formatMoney}
        tooltipTitle={(g) => g.label}
        extraRows={(g) => [{ label: "Balance", color: chartColors.savings, display: formatMoney(g.values[0] - g.values[1]) }]}
      />
    </ChartCard>
  )
}

// --- Gastos e ingresos por banco ---

const BANK_PERIODS = [
  { value: "1", label: "Este mes", subtitle: "Este mes, hasta hoy" },
  { value: "3", label: "3 meses", subtitle: "Los últimos 3 meses" },
  { value: "12", label: "12 meses", subtitle: "Los últimos 12 meses" },
]

const MAX_BANKS = 6

const shortBankName = (name: string) => (name.length > 9 ? `${name.slice(0, 8)}…` : name)

// Con qué banco se gastó más y a cuál llegó más dinero. Pide sus propios datos para poder cambiar el periodo.
export const BankBreakdownCard = ({ bank }: { bank: BankBreakdownState }) => {
  const data = bank.data
  const period = BANK_PERIODS.find((p) => p.value === String(bank.months)) ?? BANK_PERIODS[0]

  // Se muestran los bancos (y tarjetas) con más movimiento y el resto se junta en "Otros"
  const all = (data?.banks ?? []).map((b) => ({ bankId: b.bankId, creditCardId: b.creditCardId, name: b.name, expenses: b.expenses, income: b.income }))
  const rest = all.slice(MAX_BANKS - 1)
  const rows =
    all.length <= MAX_BANKS
      ? all
      : [
          ...all.slice(0, MAX_BANKS - 1),
          { bankId: null, creditCardId: null, name: "Otros", expenses: rest.reduce((s, r) => s + r.expenses, 0), income: rest.reduce((s, r) => s + r.income, 0) },
        ]
  const groups = rows.map((r) => ({ label: shortBankName(r.name), values: [r.expenses, r.income] }))
  const empty = rows.length === 0
  const onlyUnassigned = !!data && data.banks.length === 1 && data.banks[0].bankId == null && data.banks[0].creditCardId == null

  return (
    <ChartCard
      title="Gastos e ingresos por banco y tarjeta"
      subtitle={data && !empty ? `${period.subtitle} · gastaste ${formatMoney(data.expensesTotal)} y recibiste ${formatMoney(data.incomeTotal)}` : period.subtitle}
      legend={[
        { label: "Gastos", color: chartColors.expense },
        { label: "Ingresos", color: chartColors.income },
      ]}
      controls={<Segmented options={BANK_PERIODS} value={String(bank.months)} onChange={(value) => bank.setMonths(Number(value))} />}
      table={{
        columns: [
          { key: "name", label: "Banco / Tarjeta" },
          { key: "expenses", label: "Gastos", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "income", label: "Ingresos", align: "right", format: (v: unknown) => formatMoney(v as number) },
        ],
        rows,
      }}
      empty={empty}
      emptyText="Elige un banco al registrar tus gastos e ingresos y verás desde dónde gastas y adónde te llega el dinero."
    >
      {onlyUnassigned && <Text style={styles.bankNote}>Todo está sin banco todavía: elige uno al registrar un gasto o un ingreso para ver el detalle aquí.</Text>}
      <GroupedBarChart
        groups={groups}
        series={[
          { label: "Gastos", color: chartColors.expense },
          { label: "Ingresos", color: chartColors.income },
        ]}
        formatAxis={formatCompactCurrency}
        formatValue={formatMoney}
        tooltipTitle={(_, index) => rows[index].name}
      />
    </ChartCard>
  )
}

// --- Tarjetas de crédito ---

const USAGE_WARNING_AT = 70
const USAGE_CRITICAL_AT = 90

const usageColor = (pct: number) =>
  pct >= USAGE_CRITICAL_AT ? chartColors.statusCritical : pct >= USAGE_WARNING_AT ? chartColors.statusWarning : chartColors.savings

// Deuda, interés pendiente y avance de cuotas de cada tarjeta, y cuánto de su línea ya está usada.
export const CreditCardsOverviewCard = ({ cards }: { cards: CreditCardOverview[] }) => {
  const progress = useProgress(900, 0, cards)

  return (
    <ChartCard
      title="Tus tarjetas de crédito"
      subtitle={`${cards.length} ${cards.length === 1 ? "tarjeta" : "tarjetas"}`}
      table={{
        columns: [
          { key: "name", label: "Tarjeta" },
          { key: "balance", label: "Deuda", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "usagePercent", label: "Línea usada", align: "right", format: (v: unknown) => `${v} %` },
          { key: "remainingInterest", label: "Interés pendiente", align: "right", format: (v: unknown) => (v == null ? "—" : formatMoney(v as number)) },
        ],
        rows: cards,
      }}
      empty={cards.length === 0}
      emptyText="Crea o importa una tarjeta de crédito para ver aquí su deuda, sus cuotas y cuánto usas de tu línea."
    >
      <View style={styles.cardList}>
        {cards.map((card) => {
          const color = usageColor(card.usagePercent)
          return (
            <View key={card.id} style={styles.cardRow}>
              <View style={styles.cardTop}>
                <View style={styles.cardNameRow}>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {card.name}
                  </Text>
                  {card.mostUsed && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>La que más usas</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.cardPct}>{card.usagePercent} %</Text>
              </View>
              <View style={[styles.track, { backgroundColor: `${color}33` }]}>
                <View style={[styles.fillBox, { width: `${card.usagePercent * progress}%` }]}>
                  <LinearGradient colors={[color, lighten(color, 0.3)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                </View>
              </View>
              <Text style={styles.cardDetail}>
                {`Deuda: ${formatMoney(card.balance)} de ${formatMoney(card.creditLine)}`}
                {card.activePlans > 0 ? ` · Cuotas: ${card.installmentsDone}/${card.installmentsTotal}` : ""}
                {card.remainingInterest != null ? ` · Interés pendiente: ${formatMoney(card.remainingInterest)}` : ""}
              </Text>
            </View>
          )
        })}
      </View>
    </ChartCard>
  )
}

// Con qué tarjeta se gastó más en el periodo elegido. Pide sus propios datos para poder cambiar el periodo (comparte el
// hook de bancos: mismos datos, solo se queda con las tarjetas).
export const CreditCardSpendCard = ({ rows, months, onMonths }: { rows: CreditCardSpendRow[]; months: number; onMonths: (months: number) => void }) => {
  const period = BANK_PERIODS.find((p) => p.value === String(months)) ?? BANK_PERIODS[0]
  const total = rows.reduce((sum, r) => sum + r.amount, 0)
  const barRows = rows.map((r) => ({ key: r.creditCardId, label: r.name, value: r.amount, share: r.share }))

  return (
    <ChartCard
      title="Qué tarjeta usas más"
      subtitle={rows.length > 0 ? `${period.subtitle} · gastaste ${formatMoney(total)} con tarjeta` : period.subtitle}
      controls={<Segmented options={BANK_PERIODS} value={String(months)} onChange={(value) => onMonths(Number(value))} />}
      table={{
        columns: [
          { key: "label", label: "Tarjeta" },
          { key: "value", label: "Gastado", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "share", label: "% del total", align: "right", format: (v: unknown) => `${(v as number).toFixed(1).replace(".", ",")} %` },
        ],
        rows: barRows,
      }}
      empty={rows.length === 0}
      emptyText="Cuando registres o importes gastos con tarjeta, verás aquí cuál usas más."
    >
      <HorizontalBars rows={barRows} color={chartColors.expense} formatValue={formatMoney} />
    </ChartCard>
  )
}

// --- Progreso de las compras a cuotas ---

export const InstallmentPlansCard = ({ plans }: { plans: Subscription[] }) => {
  const navigation = useNavigation<{ navigate: (screen: string) => void }>()
  const rows = plans.slice(0, 8)
  const hidden = plans.length - rows.length

  return (
    <GlassCard padding={18}>
      <View style={styles.pendingHeader}>
        <View style={styles.flex}>
          <Text style={styles.pendingTitle}>Progreso de tus cuotas</Text>
          <Text style={styles.pendingSubtitle}>
            {plans.length === 0 ? "No tienes compras a cuotas activas" : `${plans.length} ${plans.length === 1 ? "compra" : "compras"} a cuotas`}
          </Text>
        </View>
        <Pressable onPress={() => navigation.navigate("Finance")} hitSlop={8} style={styles.link} accessibilityRole="link">
          <Text style={styles.linkText}>Ir a finanzas</Text>
          <Icon name="chevronRight" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      {plans.length === 0 ? (
        <View style={styles.allDone}>
          <View style={styles.allDoneIcon}>
            <Icon name="receipt" size={22} color={colors.textMuted} />
          </View>
          <Text style={styles.allDoneText}>Cuando compres o importes algo a cuotas verás aquí su avance.</Text>
        </View>
      ) : (
        <View style={styles.pendingList}>
          {rows.map((plan) => (
            <View key={plan.id} style={styles.pendingRow}>
              <View style={styles.installmentTop}>
                <Text style={styles.taskTitle} numberOfLines={1}>
                  {plan.description}
                </Text>
                <Text style={styles.installmentCount}>
                  {plan.installmentsDone}/{plan.totalInstallments}
                </Text>
              </View>
              <View style={styles.dateRow}>
                <Icon name="creditCard" size={14} color={colors.textMuted} />
                <Text style={styles.dateText} numberOfLines={1}>
                  {plan.creditCardName ?? "Sin tarjeta"}
                </Text>
                {plan.status === "paused" && (
                  <View style={styles.pausedChip}>
                    <Text style={styles.pausedText}>Pausada</Text>
                  </View>
                )}
                <Text style={[styles.dateText, styles.installmentRight]} numberOfLines={1}>
                  {plan.remainingInterest == null ? "—" : `Interés: ${formatMoney(plan.remainingInterest)}`}
                </Text>
              </View>
            </View>
          ))}
          {hidden > 0 && <Text style={styles.more}>{`y ${hidden} ${hidden === 1 ? "compra más" : "compras más"}`}</Text>}
        </View>
      )}
    </GlassCard>
  )
}

// --- Ahorro acumulado ---

export const SavingsTrendCard = ({ savings }: { savings: SavingsPoint[] }) => {
  const last = savings[savings.length - 1]
  const rows = savings.map((m) => ({ label: monthShort(m.month), total: m.total, saved: m.saved }))
  const saved = last ? Math.abs(last.saved) : 0

  return (
    <ChartCard
      title="Ahorro acumulado"
      subtitle={last ? `${formatMoney(last.total)} · ${formatMoney(saved)} ${last.saved >= 0 ? "ahorrados" : "retirados"} este mes` : undefined}
      table={{
        columns: [
          { key: "label", label: "Mes" },
          { key: "saved", label: "Ahorrado", align: "right", format: (v: unknown) => formatMoney(v as number) },
          { key: "total", label: "Acumulado", align: "right", format: (v: unknown) => formatMoney(v as number) },
        ],
        rows,
      }}
      empty={savings.every((m) => m.total === 0)}
      emptyText="Cuando tengas dinero en tu ahorro verás aquí cómo crece mes a mes."
    >
      <LineAreaChart
        data={rows as unknown as Row[]}
        series={[{ key: "total", label: "Acumulado", color: chartColors.savings, area: true, endDot: true }]}
        xLabel={(row) => String(row.label)}
        xTicks={[0, 3, 6, 9, rows.length - 1].filter((i) => i >= 0 && i < rows.length)}
        formatAxis={formatCompactCurrency}
        formatValue={formatMoney}
        tooltipTitle={(row) => String(row.label)}
      />
    </ChartCard>
  )
}

// --- Tareas por mes ---

export const TasksMonthlyCard = ({ tasks, month, day }: { tasks: MonthlyTasks[]; month: number; day: number }) => {
  const groups = tasks.slice(-6).map((m) => ({ label: monthShort(m.month), values: [m.created, m.completed] }))

  return (
    <ChartCard
      title="Tareas por mes"
      subtitle={`Últimos 6 meses · ${monthName(month)} al día ${day}`}
      legend={[
        { label: "Creadas", color: chartColors.tasksCreated },
        { label: "Completadas", color: chartColors.tasksDone },
      ]}
      table={{
        columns: [
          { key: "label", label: "Mes" },
          { key: "created", label: "Creadas", align: "right" },
          { key: "completed", label: "Completadas", align: "right" },
        ],
        rows: groups.map((g) => ({ label: g.label, created: g.values[0], completed: g.values[1] })),
      }}
      empty={groups.every((g) => g.values[0] === 0 && g.values[1] === 0)}
      emptyText="Crea y completa tareas para ver tu avance mes a mes."
    >
      <GroupedBarChart
        groups={groups}
        series={[
          { label: "Creadas", color: chartColors.tasksCreated },
          { label: "Completadas", color: chartColors.tasksDone },
        ]}
        formatAxis={(n) => String(n)}
        formatValue={(n) => String(n)}
        tooltipTitle={(g) => g.label}
        extraRows={(g) => [
          {
            label: "Cumplimiento",
            color: chartColors.tasksDone,
            display: g.values[0] > 0 ? `${Math.round((g.values[1] / g.values[0]) * 100)} %` : null,
          },
        ]}
      />
    </ChartCard>
  )
}

// --- Estado de las tareas del mes ---

export const TasksStatusCard = ({ status }: { status: TaskStatus }) => {
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const items = [
    { key: "done", label: "Completadas", value: status.completed, color: chartColors.tasksDone },
    { key: "pending", label: "Pendientes", value: status.pending, color: chartColors.tasksPending },
    { key: "overdue", label: "Vencidas", value: status.overdue, color: chartColors.tasksOverdue },
  ]
  const total = items.reduce((sum, item) => sum + item.value, 0)
  const percent = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0)
  const active = items.find((item) => item.key === activeKey)

  return (
    <ChartCard
      title="Estado de las tareas"
      subtitle={`${capitalize(monthName(status.month))} · ${total} tareas`}
      table={{
        columns: [
          { key: "label", label: "Estado" },
          { key: "value", label: "Tareas", align: "right" },
        ],
        rows: items,
      }}
      empty={total === 0}
      emptyText="Este mes todavía no creaste tareas."
    >
      <DonutChart
        items={items}
        activeKey={activeKey}
        centerBig={active ? String(active.value) : `${percent(status.completed)} %`}
        centerSmall={active ? `${active.label.toLowerCase()} · ${percent(active.value)} %` : "completadas"}
      />
      <View style={styles.statusList}>
        {items.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => setActiveKey((current) => (current === item.key ? null : item.key))}
            accessibilityRole="button"
            accessibilityLabel={`${item.label}: ${item.value}`}
            style={[styles.statusRow, activeKey === item.key && styles.statusRowActive]}
          >
            <View style={[styles.statusDot, { backgroundColor: item.color }]} />
            <Text style={styles.statusLabel}>{item.label}</Text>
            <Text style={styles.statusValue}>{item.value}</Text>
          </Pressable>
        ))}
      </View>
    </ChartCard>
  )
}

// --- Tareas pendientes ---

const byDueDate = (a: Task, b: Task) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999")

export const PendingTasksCard = ({ tasks, today, limit = 6 }: { tasks: Task[]; today: string; limit?: number }) => {
  const navigation = useNavigation<{ navigate: (screen: string) => void }>()
  const sorted = [...tasks].sort(byDueDate)
  const overdueCount = sorted.filter((t) => t.dueDate !== null && t.dueDate < today).length
  const rows = sorted.slice(0, limit)
  const hidden = sorted.length - rows.length

  return (
    <GlassCard padding={18}>
      <View style={styles.pendingHeader}>
        <View style={styles.flex}>
          <Text style={styles.pendingTitle}>Tareas pendientes</Text>
          <Text style={styles.pendingSubtitle}>
            {sorted.length === 0
              ? "Todo al día"
              : `${sorted.length} por hacer${overdueCount > 0 ? ` · ${overdueCount} ${overdueCount === 1 ? "vencida" : "vencidas"}` : ""}`}
          </Text>
        </View>
        <Pressable onPress={() => navigation.navigate("Tasks")} hitSlop={8} style={styles.link} accessibilityRole="link">
          <Text style={styles.linkText}>Ir a tareas</Text>
          <Icon name="chevronRight" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      {sorted.length === 0 ? (
        <View style={styles.allDone}>
          <View style={styles.allDoneIcon}>
            <Icon name="check" size={22} color={colors.emeraldSoft} />
          </View>
          <Text style={styles.allDoneText}>No tienes tareas pendientes.</Text>
        </View>
      ) : (
        <View style={styles.pendingList}>
          {rows.map((task) => {
            const overdue = task.dueDate !== null && task.dueDate < today
            return (
              <View key={task.id} style={styles.pendingRow}>
                <Text style={styles.taskTitle} numberOfLines={1}>
                  {task.title}
                </Text>
                {!!task.description && (
                  <Text style={styles.taskDescription} numberOfLines={1}>
                    {task.description}
                  </Text>
                )}
                <View style={styles.dateRow}>
                  <Icon name="calendar" size={14} color={colors.textMuted} />
                  <Text style={styles.dateText}>{task.dueDate ? formatDate(task.dueDate) : "Sin fecha"}</Text>
                  {overdue && (
                    <View style={styles.overdueChip}>
                      <Icon name="alert" size={12} color={colors.roseSoft} />
                      <Text style={styles.overdueText}>Vencida</Text>
                    </View>
                  )}
                </View>
              </View>
            )
          })}
          {hidden > 0 && <Text style={styles.more}>{`y ${hidden} ${hidden === 1 ? "tarea más" : "tareas más"}`}</Text>}
        </View>
      )}
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  bankNote: { color: colors.textMuted, fontSize: fontSize.xs, marginBottom: 8, lineHeight: 17 },
  flex: { flex: 1 },
  statusList: { marginTop: 18, gap: 4 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 12 },
  statusRowActive: { backgroundColor: "rgba(255,255,255,0.1)" },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusLabel: { flex: 1, color: "rgba(255,255,255,0.88)", fontSize: fontSize.md },
  statusValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },

  pendingHeader: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  pendingTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  pendingSubtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 3 },
  link: { flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 4 },
  linkText: { color: colors.textSecondary, fontSize: fontSize.sm },
  pendingList: { marginTop: 12 },
  pendingRow: { paddingVertical: 12, gap: 3, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline },
  taskTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "600" },
  taskDescription: { color: colors.textMuted, fontSize: fontSize.sm },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  dateText: { color: colors.textSecondary, fontSize: fontSize.sm },
  overdueChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(253,164,175,0.35)",
    backgroundColor: "rgba(244,63,94,0.15)",
  },
  overdueText: { color: colors.roseSoft, fontSize: fontSize.xs, fontWeight: "600" },
  more: { color: colors.textFaint, fontSize: fontSize.xs, textAlign: "center", paddingTop: 10 },
  allDone: { alignItems: "center", paddingVertical: 24, gap: 10 },
  allDoneIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.glassFill },
  allDoneText: { color: colors.textMuted, fontSize: fontSize.sm },

  cardList: { gap: 18 },
  cardRow: { gap: 7 },
  cardTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  cardNameRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  cardName: { flex: 1, color: "rgba(255,255,255,0.9)", fontSize: fontSize.md, fontWeight: "600" },
  badge: { flexShrink: 0, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: colors.glassFill },
  badgeText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "600" },
  cardPct: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  track: { height: 7, borderRadius: 4, overflow: "hidden" },
  fillBox: { height: 7, borderRadius: 4, overflow: "hidden" },
  cardDetail: { color: colors.textMuted, fontSize: fontSize.xs, lineHeight: 17 },

  installmentTop: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  installmentCount: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  installmentRight: { marginLeft: "auto" },
  pausedChip: {
    marginLeft: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassFill,
  },
  pausedText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "600" },
})
