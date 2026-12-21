// Formas de los datos que devuelve la API (ya normalizados por los Utils compartidos).
// El código compartido con la web está en JavaScript, así que estos tipos se aplican con un cast donde se usa.

export type Profile = {
  id: string
  email: string
  fullName: string
  avatarUrl: string | null
  birthDate: string | null // "YYYY-MM-DD"
  age: number | null
  country: string | null
  city: string | null
  createdAt: string
  // Moneda principal (código ISO 4217): en ella están la billetera, los gráficos y todos los montos
  currency: string
}

export type ProfileState = {
  profile: Profile | null
  loading: boolean
  setProfile: (profile: Profile) => void
  reload: () => Promise<void>
}

// --- Tareas ---

export type Task = {
  id: string
  title: string
  description: string
  isCompleted: boolean
  priority: number // 0 Baja, 1 Media, 2 Alta
  dueDate: string | null // "YYYY-MM-DD"
  createdAt: string
  completedAt: string | null
}

// --- Finanzas ---

export type Wallet = { spendableBalance: number; savingsBalance: number; totalBalance: number }

export type Category = { id: string; name: string }

// Banco (o "Efectivo", o lo que el usuario quiera) con el que gasta o al que recibe. Lo crea cada usuario, como las categorías.
export type Bank = { id: string; name: string }

// Tarjeta de crédito del usuario. balance es la deuda actual (sube con cada gasto con tarjeta, baja al pagarla) y available
// lo que queda de línea de crédito (creditLine - balance). closingDay y dueDay son el día del mes (1-31) de cierre y de pago.
export type CreditCard = {
  id: string
  name: string
  creditLine: number
  closingDay: number
  dueDay: number
  currency: string
  balance: number
  available: number
  bankId: string | null
  bankName: string | null
}

export type Income = {
  id: string
  description: string
  totalAmount: number
  savingsPercentage: number
  savingsAmount: number
  spendableAmount: number
  incomeDate: string // "YYYY-MM-DD"
  isReceived: boolean
  // true si viene de un estado de cuenta importado (no mueve el saldo)
  isImported?: boolean
  bankId?: string | null
  bankName?: string | null
  // Ingreso en otra moneda: totalAmount ya está en la moneda principal; aquí el monto original, su moneda y el tipo de cambio usado
  originalCurrency?: string | null
  originalAmount?: number | null
  exchangeRate?: number | null
}

export type Expense = {
  id: string
  description: string
  categoryId: string
  categoryName: string
  expenseDate: string // "YYYY-MM-DD"
  grossAmount: number
  calculateIgv: boolean
  igvAmount: number
  // Presente si el gasto lo generó una suscripción
  subscriptionId?: string | null
  // true si viene de un estado de cuenta importado (no mueve el saldo)
  isImported?: boolean
  // Compra en otra moneda: grossAmount ya está en la moneda principal; aquí quedan el monto original, su moneda y el tipo de cambio
  // (el que aplicó el banco, o el que se usó al registrarla)
  originalCurrency?: string | null
  originalAmount?: number | null
  exchangeRate?: number | null
  bankId?: string | null
  bankName?: string | null
  creditCardId?: string | null
  creditCardName?: string | null
}

export type SubscriptionStatus = "scheduled" | "due" | "insufficient" | "paused" | "completed"

// Gasto que se repite cada mes. status: programada | por confirmar (manual) | sin saldo (automática) | pausada | terminada.
// Si totalInstallments no es null es una compra a cuotas (termina al pagar la última): grossAmount es el valor de cada cuota.
export type Subscription = {
  id: string
  description: string
  grossAmount: number
  calculateIgv: boolean
  igvAmount: number
  dayOfMonth: number
  autoCharge: boolean
  isActive: boolean
  nextDueDate: string // "YYYY-MM-DD"
  pendingCount: number
  status: SubscriptionStatus
  categoryId: string
  categoryName: string
  totalInstallments: number | null
  installmentsDone: number
  principal: number | null // precio al contado, si se conoce
  remainingDebt: number
  totalInterest: number | null
  remainingInterest: number | null
  annualRatePercent: number | null
  bankId: string | null
  bankName: string | null
  creditCardId: string | null
  creditCardName: string | null
  // Moneda de la suscripción (siempre viene: la principal si no tiene otra). grossAmount, igvAmount, principal y la deuda están en ella.
  currency: string
  // Lo que vale hoy cada cobro en la moneda principal (null si hoy no hay tipo de cambio) y el cambio de hoy que lo produce
  // (null si es la misma moneda o no hay tipo de cambio)
  mainAmount: number | null
  currentRate: number | null
}

// --- Monedas ---

// Los tipos de cambio de referencia: cuántas unidades de cada moneda vale 1 dólar
export type RatesInfo = {
  base: string
  updatedAt: string | null
  source: string | null
  attributionName: string
  attributionUrl: string
  rates: Record<string, number>
}

export type MainCurrency = { currency: string; country: string | null; canChange: boolean }

// Lo que devuelve useMoneyField (Hooks/UseMoneyField.js): la moneda de un monto, su tipo de cambio y la conversión estimada
export type MoneyFieldState = {
  main: string
  currency: string
  setCurrency: (code: string) => void
  rate: string
  setRate: (text: string) => void
  foreign: boolean
  auto: number | null
  effectiveRate: number | null
  rateInvalid: boolean
  converted: number
  ready: boolean
  payload: () => { currency: string | null; exchangeRate: number | null }
  ratesInfo: RatesInfo | null
  ratesStatus: "idle" | "loading" | "ready" | "failed"
}

// --- Calculadora "¿Me alcanza?" (Utils/Budget.js y Hooks/UseBudget.js) ---

export type BudgetScenarioType = "oneOff" | "monthlyExpense" | "income" | "installments"

// Un escenario inventado, tal como lo escribe el usuario (todo texto). month: dentro de cuántos meses empieza ("0" = este mes)
export type BudgetScenario = {
  id: string
  type: BudgetScenarioType
  enabled: boolean
  amount: string
  month: string
  repeat: "once" | "monthly"
  count: string
  tea: string
}

// Un mes de la proyección. before = solo lo que ya existe; after = además los escenarios activos
export type BudgetMonth = {
  offset: number // 0 = el mes actual
  year: number
  month: number // 0 a 11
  key: string
  label: string
  short: string
  long: string
  before: number
  after: number
}

// Algo ya programado de este mes: un ingreso por recibir o el cobro de una suscripción o cuota
export type BudgetItem = { offset: number; date: string; title: string; amount: number; late: boolean; installment?: boolean }

export type BudgetScenarioResult = {
  id: string
  active: boolean
  // Efecto en este mes y en todos los meses proyectados (positivo = entra dinero)
  now: number
  total: number
  plan: { ready: boolean; error: string | null; type: BudgetScenarioType; from: number }
}

export type BudgetProjection = {
  months: BudgetMonth[]
  start: { spendable: number; savings: number; total: number }
  scheduled: { incomes: BudgetItem[]; charges: BudgetItem[]; unknown: number }
  scenarios: BudgetScenarioResult[]
  fixedNext: number
  summary: {
    endBefore: number
    endAfter: number
    lowestBefore: BudgetMonth
    lowestAfter: BudgetMonth
    redBefore: BudgetMonth | null
    redAfter: BudgetMonth | null
    activeCount: number
  }
}

export type BudgetVerdict = { tone: "success" | "danger"; icon: "check" | "alert"; title: string; detail: string }

export type BudgetMonthChoice = { value: string; label: string; short: string }

export type BudgetState = {
  loading: boolean
  refreshing: boolean
  error: string
  reload: () => Promise<void>
  today: string
  wallet: Wallet | null
  includeSavings: boolean
  setIncludeSavings: (value: boolean) => void
  includeScheduled: boolean
  setIncludeScheduled: (value: boolean) => void
  horizon: number
  setHorizon: (months: number) => void
  habit: { enabled: boolean; income: string; spending: string; months: number; failed: boolean }
  setHabitEnabled: (value: boolean) => void
  setHabitIncome: (text: string) => void
  setHabitSpending: (text: string) => void
  scenarios: BudgetScenario[]
  addScenario: (type: BudgetScenarioType) => string
  updateScenario: (id: string, changes: Partial<BudgetScenario>) => void
  removeScenario: (id: string) => void
  projection: BudgetProjection | null
  verdict: BudgetVerdict | null
  notesFor: (item: BudgetScenarioResult) => string[]
}

// --- Calendario ---

export type CalendarKind = "taskHigh" | "taskMedium" | "taskLow" | "expense" | "income" | "subscription" | "cardClosing" | "cardDue"

// Algo que pasa un día: una tarea que vence, un gasto, un ingreso, el cobro de una suscripción, o el cierre/pago de una
// tarjeta de crédito (ver Utils/Calendar.js)
export type CalendarEvent = {
  id: string
  type: "task" | "expense" | "income" | "subscription" | "creditCard"
  kind: CalendarKind
  date: string // "YYYY-MM-DD"
  title: string
  detail: string
  note: string
  amount: number | null
  status: { label: string; tone: "success" | "warning" | "danger" | "neutral" } | null
  done: boolean
  received?: boolean
  installment?: boolean
}

export type CalendarCell = { date: string; day: number; inMonth: boolean }

export type CalendarState = {
  cursor: { year: number; month: number } // mes visible (month: 0 a 11)
  today: string
  selected: string
  grid: CalendarCell[]
  eventsByDate: Record<string, CalendarEvent[]>
  selectedEvents: CalendarEvent[]
  undatedTasks: number
  loading: boolean
  refreshing: boolean
  error: string
  goTo: (target: { year: number; month: number }) => void
  goPrev: () => void
  goNext: () => void
  goToday: () => void
  selectDay: (date: string) => void
  reload: () => Promise<void>
}

// --- Dashboard ---

export type Metric = { current: number; previous: number; changePercent: number | null }

export type Summary = {
  year: number
  month: number
  day: number
  balance: Metric
  income: Metric
  expenses: Metric
  tasksCompleted: Metric
}

export type PacePoint = { day: number; current: number | null; previous: number | null }

export type Pace = {
  year: number
  month: number
  day: number
  currentTotal: number
  previousSamePeriodTotal: number
  previousMonthTotal: number
  changePercent: number | null
  points: PacePoint[]
}

export type CategoryExpense = { categoryId: string; name: string; amount: number; percentage: number }

export type CategoriesData = {
  year: number
  month: number
  total: number
  previousSamePeriodTotal: number
  previousMonthTotal: number
  changePercent: number | null
  categories: CategoryExpense[]
}

export type MonthlyFinance = { year: number; month: number; income: number; expenses: number }
export type SavingsPoint = { year: number; month: number; saved: number; total: number }
export type MonthlyTasks = { year: number; month: number; created: number; completed: number }
export type TaskStatus = { year: number; month: number; completed: number; pending: number; overdue: number }

// Compras a cuotas que se están pagando. remainingInterest es null si ninguna tiene precio al contado.
export type InstallmentsSummary = {
  activePlans: number
  remainingDebt: number
  monthTotal: number
  monthPending: number
  remainingInterest: number | null
}

// Gastos e ingresos de un banco o de una tarjeta de crédito (los dos son null para lo que no tiene ninguno; nunca los dos a la vez)
export type BankAmounts = { bankId: string | null; creditCardId: string | null; name: string; expenses: number; income: number }

export type BankBreakdown = { year: number; month: number; months: number; expensesTotal: number; incomeTotal: number; banks: BankAmounts[] }

// Una fila por tarjeta del usuario (Utils/CreditCardInsights.creditCardOverview): deuda, línea usada, avance de sus
// cuotas y cuánto se le gastó en el periodo elegido. mostUsed marca la que más gasto tuvo.
export type CreditCardOverview = {
  id: string
  name: string
  balance: number
  creditLine: number
  usagePercent: number
  closingDay: number
  dueDay: number
  monthSpend: number
  monthShare: number
  mostUsed: boolean
  activePlans: number
  remainingDebt: number
  remainingInterest: number | null
  installmentsDone: number
  installmentsTotal: number
}

// Cuánto se gastó con una tarjeta en el periodo elegido (Utils/CreditCardInsights.creditCardSpendRows)
export type CreditCardSpendRow = { creditCardId: string; name: string; amount: number; share: number }

// Cada sección es null si su petición falló: las demás se muestran igual.
export type DashboardData = {
  summary: Summary | null
  pace: Pace | null
  categories: CategoriesData | null
  finance: MonthlyFinance[] | null
  savings: SavingsPoint[] | null
  tasksByMonth: MonthlyTasks[] | null
  taskStatus: TaskStatus | null
  tasks: Task[] | null
  installments: InstallmentsSummary | null
  wallet: Wallet | null
  creditCards: CreditCard[] | null
  subscriptions: Subscription[] | null
}

export type DashboardState = {
  loading: boolean
  refreshing: boolean
  data: DashboardData | null
  today: string
  reload: () => void
  // Cambia con cada recarga; los gráficos que piden sus propios datos la usan para volver a pedirlos
  version: number
}

// Gastos e ingresos por banco con su propio selector de periodo (1 = el mes actual, 3 y 12 = últimos meses)
export type BankBreakdownState = {
  months: number
  setMonths: (months: number) => void
  loading: boolean
  failed: boolean
  data: BankBreakdown | null
}
