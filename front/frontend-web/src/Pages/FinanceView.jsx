import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import ConfirmModal from "../Components/ConfirmModal"
import { COLORS } from "../Components/Dashboard/chartTheme"
import GlassCard from "../Components/Dashboard/GlassCard"
import BalanceCard from "../Components/Finance/BalanceCard"
import CategoryFormModal from "../Components/Finance/CategoryFormModal"
import CreditCardDetailModal from "../Components/Finance/CreditCardDetailModal"
import CreditCardFormModal from "../Components/Finance/CreditCardFormModal"
import CreditCardsTable from "../Components/Finance/CreditCardsTable"
import ExpenseFormModal from "../Components/Finance/ExpenseFormModal"
import ExpensesTable from "../Components/Finance/ExpensesTable"
import InstallmentsTable from "../Components/Finance/InstallmentsTable"
import IncomeFormModal from "../Components/Finance/IncomeFormModal"
import IncomesTable from "../Components/Finance/IncomesTable"
import ConfirmSubscriptionModal from "../Components/Finance/ConfirmSubscriptionModal"
import SubscriptionFormModal from "../Components/Finance/SubscriptionFormModal"
import SubscriptionsTable from "../Components/Finance/SubscriptionsTable"
import ReceiveIncomeModal from "../Components/Finance/ReceiveIncomeModal"
import SavingsAdjustModal from "../Components/Finance/SavingsAdjustModal"
import TransferModal from "../Components/Finance/TransferModal"
import Icon from "../Components/Icon"
import Segmented from "../Components/Segmented"
import useApi from "../Hooks/UseApi"
import { todayString } from "../Utils/Dates"
import { on } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT, chargeDayText, incomeDeleteMessage, monthlySubscriptionCost, typedAmountText } from "../Utils/Finance"
import { formatDate, formatMoney } from "../Utils/Format"

const TABS = [
  { value: "expenses", label: "Gastos" },
  { value: "incomes", label: "Ingresos" },
  { value: "subscriptions", label: "Suscripciones" },
  { value: "installments", label: "Cuotas" },
  { value: "credit-cards", label: "Tarjetas" },
]

const primaryButton =
  "flex cursor-pointer items-center gap-2 rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:scale-[0.99]"
const ghostButton =
  "flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"

const currentPeriod = () => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

const monthLabel = ({ month, year }) => {
  const label = new Date(year, month - 1, 1).toLocaleDateString("es", { month: "long", year: "numeric" })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const EmptyState = ({ icon, title, text }) => (
  <div className="flex flex-col items-center py-14 text-center">
    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white/70">
      <Icon name={icon} className="h-7 w-7" />
    </span>
    <p className="mt-4 text-base font-semibold">{title}</p>
    <p className="mt-1 text-sm text-white/55">{text}</p>
  </div>
)

const Skeleton = () => (
  <div className="space-y-3" aria-busy="true">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="h-12 animate-pulse rounded-xl bg-white/10" />
    ))}
  </div>
)

const FinanceView = () => {
  const {
    apiGetWallet,
    apiTransferFunds,
    apiSetSavings,
    apiGetIncomes,
    apiCreateIncome,
    apiDeleteIncome,
    apiReceiveIncome,
    apiGetCategories,
    apiCreateCategory,
    apiGetExpenses,
    apiCreateExpense,
    apiUpdateExpense,
    apiDeleteExpense,
    apiGetSubscriptions,
    apiCreateSubscription,
    apiUpdateSubscription,
    apiSetSubscriptionActive,
    apiConfirmSubscription,
    apiSkipSubscription,
    apiDeleteSubscription,
    apiGetDashboard,
    apiGetBanks,
    apiCreateBank,
    apiGetCreditCards,
    apiCreateCreditCard,
    apiUpdateCreditCard,
    apiDeleteCreditCard,
    apiPayCreditCard,
  } = useApi()

  const [wallet, setWallet] = useState(null)
  const [categories, setCategories] = useState([])
  const [banks, setBanks] = useState([])
  const [creditCards, setCreditCards] = useState([])
  const [incomes, setIncomes] = useState([])
  const [expenses, setExpenses] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [installmentSummary, setInstallmentSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expensesLoading, setExpensesLoading] = useState(true)

  const [tab, setTab] = useState("expenses")
  const [period, setPeriod] = useState(currentPeriod)

  const [expenseModal, setExpenseModal] = useState({ open: false, expense: null, kind: "single" })
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [receiving, setReceiving] = useState(null)
  const [savingsModalOpen, setSavingsModalOpen] = useState(false)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [subscriptionEditing, setSubscriptionEditing] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const [incomeToDelete, setIncomeToDelete] = useState(null)
  const [deletingIncome, setDeletingIncome] = useState(false)
  const [subToDelete, setSubToDelete] = useState(null)
  const [deletingSub, setDeletingSub] = useState(false)
  const [busySubId, setBusySubId] = useState(null)
  const [creditCardModal, setCreditCardModal] = useState({ open: false, card: null })
  const [cardToDelete, setCardToDelete] = useState(null)
  const [deletingCard, setDeletingCard] = useState(false)
  const [cardDetail, setCardDetail] = useState(null)
  const [dataVersion, setDataVersion] = useState(0)

  // Resumen de las compras a cuotas. Es secundario: si falla, la pantalla funciona igual y las tarjetas muestran "—".
  const loadInstallmentSummary = useCallback(
    () => apiGetDashboard("installments", { today: todayString() }).catch(() => null),
    [apiGetDashboard],
  )

  // Carga inicial: billetera, categorías e ingresos
  useEffect(() => {
    let cancelled = false

    Promise.all([apiGetWallet(), apiGetCategories(), apiGetIncomes(), apiGetSubscriptions(), loadInstallmentSummary(), apiGetBanks(), apiGetCreditCards()])
      .then(([walletData, categoryData, incomeData, subscriptionData, summaryData, bankData, creditCardData]) => {
        if (cancelled) return
        setWallet(walletData)
        setCategories(categoryData)
        setBanks(bankData)
        setCreditCards(creditCardData)
        setIncomes(incomeData)
        setSubscriptions(subscriptionData)
        setInstallmentSummary(summaryData)
      })
      .catch((error) => {
        if (!cancelled) toast.error("No se pudieron cargar tus finanzas", { description: error.message })
      })
      .finally(() => !cancelled && setLoading(false))

    return () => {
      cancelled = true
    }
  }, [apiGetWallet, apiGetCategories, apiGetIncomes, apiGetSubscriptions, loadInstallmentSummary, apiGetBanks, apiGetCreditCards])

  // Gastos del mes elegido
  useEffect(() => {
    let cancelled = false

    apiGetExpenses(period)
      .then((data) => !cancelled && setExpenses(data))
      .catch((error) => {
        if (!cancelled) toast.error("No se pudieron cargar los gastos", { description: error.message })
      })
      .finally(() => !cancelled && setExpensesLoading(false))

    return () => {
      cancelled = true
    }
  }, [apiGetExpenses, period])

  // Tras cualquier cambio, la billetera y las listas se vuelven a pedir al servidor. Las tarjetas también: un gasto editado o
  // eliminado puede cambiar la deuda de la que tenía (o la que pasa a tener), y el detalle de tarjeta abierto la debe reflejar.
  const reloadAll = useCallback(async () => {
    try {
      const [walletData, incomeData, expenseData, subscriptionData, summaryData, creditCardData] = await Promise.all([
        apiGetWallet(),
        apiGetIncomes(),
        apiGetExpenses(period),
        apiGetSubscriptions(),
        loadInstallmentSummary(),
        apiGetCreditCards(),
      ])
      setWallet(walletData)
      setIncomes(incomeData)
      setExpenses(expenseData)
      setSubscriptions(subscriptionData)
      setInstallmentSummary(summaryData)
      setCreditCards(creditCardData)
      setCardDetail((prev) => (prev ? (creditCardData.find((c) => c.id === prev.id) ?? null) : null))
      // Avisa al detalle de tarjeta (si está abierto) que vuelva a pedir sus propios gastos
      setDataVersion((v) => v + 1)
    } catch (error) {
      toast.error("No se pudieron actualizar los datos", { description: error.message })
    }
  }, [apiGetWallet, apiGetIncomes, apiGetExpenses, apiGetSubscriptions, loadInstallmentSummary, apiGetCreditCards, period])

  // Un ingreso se confirmó desde el aviso del layout
  useEffect(() => {
    return on(FINANCE_UPDATED_EVENT, reloadAll)
  }, [reloadAll])

  const sortedCategories = useMemo(() => [...categories].sort((a, b) => a.name.localeCompare(b.name, "es")), [categories])

  const today = todayString()
  const isCurrentPeriod = period.month === currentPeriod().month && period.year === currentPeriod().year
  const monthTotal = expenses.reduce((sum, e) => sum + e.grossAmount, 0)
  const monthIgv = expenses.reduce((sum, e) => sum + e.igvAmount, 0)
  const dueCount = incomes.filter((i) => !i.isReceived && i.incomeDate <= today).length
  // Las compras a cuotas son suscripciones con fin: viven en su propia pestaña
  const plainSubscriptions = subscriptions.filter((s) => s.totalInstallments == null)
  const plans = subscriptions.filter((s) => s.totalInstallments != null)
  const dueSubscriptions = plainSubscriptions.filter((s) => s.status === "due").length
  const insufficientSubscriptions = plainSubscriptions.filter((s) => s.status === "insufficient").length
  const duePlans = plans.filter((s) => s.status === "due").length
  const insufficientPlans = plans.filter((s) => s.status === "insufficient").length

  const shiftMonth = (delta) => {
    const date = new Date(period.year, period.month - 1 + delta, 1)
    setExpensesLoading(true)
    setPeriod({ month: date.getMonth() + 1, year: date.getFullYear() })
  }

  // --- Acciones. Cada una avisa del error y lo vuelve a lanzar para que su modal siga abierto. ---

  const handleCreateCategory = async (name) => {
    try {
      const created = await apiCreateCategory({ name })
      setCategories((list) => [...list, created])
      toast.success("Categoría creada", { description: created.name })
      return created
    } catch (error) {
      toast.error("No se pudo crear la categoría", { description: error.message })
      throw error
    }
  }

  const handleCreateBank = async (name) => {
    try {
      const created = await apiCreateBank({ name })
      setBanks((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name, "es")))
      toast.success("Banco creado", { description: created.name })
      return created
    } catch (error) {
      toast.error("No se pudo crear el banco", { description: error.message })
      throw error
    }
  }

  // --- Tarjetas de crédito ---

  const sortCards = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name, "es"))

  const handleCreateCreditCard = async (values) => {
    try {
      const created = await apiCreateCreditCard(values)
      setCreditCards((list) => sortCards([...list, created]))
      toast.success("Tarjeta creada", { description: created.name })
      return created
    } catch (error) {
      toast.error("No se pudo crear la tarjeta", { description: error.message })
      throw error
    }
  }

  const handleUpdateCreditCard = async (values) => {
    try {
      const updated = await apiUpdateCreditCard(creditCardModal.card.id, values)
      setCreditCards((list) => sortCards(list.map((c) => (c.id === updated.id ? updated : c))))
      toast.success("Tarjeta actualizada", { description: updated.name })
      // Si el nombre cambió, los gastos y suscripciones ya cargados todavía muestran el anterior: se vuelven a pedir
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo guardar la tarjeta", { description: error.message })
      throw error
    }
  }

  const handleDeleteCreditCard = async () => {
    setDeletingCard(true)
    try {
      await apiDeleteCreditCard(cardToDelete.id)
      setCreditCards((list) => list.filter((c) => c.id !== cardToDelete.id))
      toast.success("Tarjeta eliminada", { description: "Los gastos y cuotas que ya registró se conservan, sin tarjeta" })
      setCardToDelete(null)
      // Los gastos y suscripciones ya cargados todavía muestran la tarjeta borrada: se vuelven a pedir
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo eliminar la tarjeta", { description: error.message })
    } finally {
      setDeletingCard(false)
    }
  }

  const handlePayCreditCard = async (amount, fromSavings) => {
    try {
      const updated = await apiPayCreditCard(cardDetail.id, { amount, fromSavings })
      setCreditCards((list) => sortCards(list.map((c) => (c.id === updated.id ? updated : c))))
      setCardDetail(updated)
      toast.success("Pago registrado", { description: `${formatMoney(amount)} · ${updated.name}` })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo pagar la tarjeta", { description: error.message })
      throw error
    }
  }

  const handleSaveExpense = async (values) => {
    if (values.kind !== "single") return handleCreateSubscription(values)

    try {
      if (expenseModal.expense) {
        await apiUpdateExpense(expenseModal.expense.id, values)
        toast.success("Gasto actualizado")
      } else {
        await apiCreateExpense(values)
        toast.success("Gasto registrado", { description: typedAmountText(values.grossAmount, values.currency) })
      }
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo guardar el gasto", { description: error.message })
      throw error
    }
  }

  const handleDeleteExpense = async () => {
    setDeleting(true)
    try {
      await apiDeleteExpense(toDelete.id)
      toast.success("Gasto eliminado", {
        description: toDelete.isImported ? "Era un movimiento importado: tu saldo no cambió" : `Se devolvieron ${formatMoney(toDelete.grossAmount)} a tu saldo disponible`,
      })
      setToDelete(null)
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo eliminar el gasto", { description: error.message })
    } finally {
      setDeleting(false)
    }
  }

  const handleCreateIncome = async (values) => {
    try {
      await apiCreateIncome(values)
      toast.success(values.isReceived ? "Ingreso registrado" : "Ingreso programado", {
        description: `${values.description} · ${typedAmountText(values.totalAmount, values.currency)}`,
      })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo registrar el ingreso", { description: error.message })
      throw error
    }
  }

  const handleDeleteIncome = async () => {
    setDeletingIncome(true)
    try {
      await apiDeleteIncome(incomeToDelete.id)
      toast.success("Ingreso eliminado", { description: incomeToDelete.description })
      setIncomeToDelete(null)
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo eliminar el ingreso", { description: error.message })
    } finally {
      setDeletingIncome(false)
    }
  }

  const handleReceiveIncome = async (percentage, exchangeRate) => {
    try {
      const income = await apiReceiveIncome(receiving.id, percentage, exchangeRate)
      toast.success("Ingreso confirmado", { description: `${income.description} · ${formatMoney(income.totalAmount)}` })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo confirmar el ingreso", { description: error.message })
      throw error
    }
  }

  // Ajuste manual del ahorro y traspasos: el servidor responde con la billetera ya actualizada.
  const handleSetSavings = async (savingsBalance) => {
    try {
      setWallet(await apiSetSavings(savingsBalance))
      toast.success("Ahorro actualizado", { description: formatMoney(savingsBalance) })
    } catch (error) {
      toast.error("No se pudo actualizar el ahorro", { description: error.message })
      throw error
    }
  }

  const handleTransfer = async (values) => {
    try {
      setWallet(await apiTransferFunds(values))
      toast.success("Traspaso realizado", {
        description: `${formatMoney(values.amount)} · ${values.moveToSpendable ? "Ahorro → Disponible" : "Disponible → Ahorro"}`,
      })
    } catch (error) {
      toast.error("No se pudo traspasar", { description: error.message })
      throw error
    }
  }

  // --- Suscripciones ---

  // Crea una suscripción o, si values trae totalInstallments, una compra a cuotas
  const handleCreateSubscription = async (values) => {
    const isPlan = values.kind === "installments"
    const noun = isPlan ? "Compra a cuotas" : "Suscripción"
    try {
      const created = await apiCreateSubscription({
        description: values.description,
        grossAmount: values.grossAmount,
        calculateIgv: values.calculateIgv,
        categoryId: values.categoryId,
        firstDueDate: values.expenseDate,
        autoCharge: values.autoCharge,
        totalInstallments: values.totalInstallments,
        principal: values.principal,
        paidInstallments: values.paidInstallments,
        bankId: values.bankId,
        creditCardId: values.creditCardId,
        currency: values.currency,
      })
      const detail = isPlan
        ? `${values.description} · ${values.totalInstallments} cuotas de ${typedAmountText(values.grossAmount, values.currency)} · ${chargeDayText(created.dayOfMonth)}`
        : `${values.description} · ${typedAmountText(values.grossAmount, values.currency)} · ${chargeDayText(created.dayOfMonth)}`
      if (created.status === "insufficient") {
        toast.warning(`${noun} creada, cobro pendiente`, {
          description: `${detail}. Tu saldo de hoy no alcanza: se cobrará cuando haya saldo.`,
        })
      } else if (created.status === "due") {
        toast.success(`${noun} creada`, { description: `${detail}. ${isPlan ? "La cuota" : "El primer cobro"} está por confirmar.` })
      } else {
        toast.success(`${noun} creada`, { description: detail })
      }
      await reloadAll()
      setTab(isPlan ? "installments" : "subscriptions")
    } catch (error) {
      toast.error(`No se pudo crear la ${isPlan ? "compra a cuotas" : "suscripción"}`, { description: error.message })
      throw error
    }
  }

  const handleUpdateSubscription = async (values) => {
    try {
      await apiUpdateSubscription(subscriptionEditing.id, values)
      toast.success(subscriptionEditing.totalInstallments != null ? "Compra a cuotas actualizada" : "Suscripción actualizada")
      await reloadAll()
    } catch (error) {
      toast.error(subscriptionEditing.totalInstallments != null ? "No se pudo guardar la compra a cuotas" : "No se pudo guardar la suscripción", { description: error.message })
      throw error
    }
  }

  // Confirma el cobro pendiente (o el próximo, si se paga por adelantado) con la fecha en que se pagó
  const handleConfirmSubscription = async (paidDate) => {
    try {
      await apiConfirmSubscription(confirming.id, { dueDate: confirming.nextDueDate, paidDate })
      toast.success("Pago registrado", {
        description: `${confirming.description}${confirming.totalInstallments != null ? ` (cuota ${confirming.installmentsDone + 1}/${confirming.totalInstallments})` : ""} · ${formatMoney(confirming.grossAmount, confirming.currency)}`,
      })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo confirmar el pago", { description: error.message })
      throw error
    }
  }

  const handleSkipSubscription = async (subscription) => {
    setBusySubId(subscription.id)
    try {
      await apiSkipSubscription(subscription.id, subscription.nextDueDate)
      toast.success("Cobro omitido", { description: `${subscription.description} · no se registró ningún gasto` })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo omitir el cobro", { description: error.message })
    } finally {
      setBusySubId(null)
    }
  }

  const handleToggleSubscription = async (subscription) => {
    setBusySubId(subscription.id)
    try {
      await apiSetSubscriptionActive(subscription.id, !subscription.isActive)
      toast.success(subscription.isActive ? "Suscripción pausada" : "Suscripción reanudada", { description: subscription.description })
      await reloadAll()
    } catch (error) {
      toast.error("No se pudo cambiar el estado", { description: error.message })
    } finally {
      setBusySubId(null)
    }
  }

  const handleDeleteSubscription = async () => {
    setDeletingSub(true)
    try {
      await apiDeleteSubscription(subToDelete.id)
      toast.success(subToDelete.totalInstallments != null ? "Compra a cuotas eliminada" : "Suscripción eliminada", {
        description: "Los gastos que ya registró se conservan",
      })
      setSubToDelete(null)
      await reloadAll()
    } catch (error) {
      toast.error(subToDelete.totalInstallments != null ? "No se pudo eliminar la compra a cuotas" : "No se pudo eliminar la suscripción", { description: error.message })
    } finally {
      setDeletingSub(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex animate-rise flex-wrap items-end justify-between gap-4 motion-reduce:animate-none">
        <div>
          <p className="text-sm text-white/55">Tu billetera</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Finanzas</h1>
        </div>
        <button type="button" onClick={() => setTransferModalOpen(true)} disabled={!wallet} className={`${ghostButton} disabled:cursor-not-allowed disabled:opacity-50`}>
          <Icon name="swap" className="h-4.5 w-4.5" />
          Traspasar
        </button>
      </header>

      {/* Saldos: el disponible se mueve con cada gasto; el ahorro solo cambia si lo ajustas o traspasas */}
      <section className="grid gap-5 sm:grid-cols-3">
        <BalanceCard
          label="Saldo disponible"
          icon="wallet"
          color={COLORS.income}
          value={wallet?.spendableBalance}
          hint="Se descuenta con cada gasto"
          delay={60}
        />
        <BalanceCard
          label="Ahorro"
          icon="lock"
          color={COLORS.savings}
          value={wallet?.savingsBalance}
          hint="Reservado: toca para ajustarlo"
          delay={120}
          onClick={wallet ? () => setSavingsModalOpen(true) : undefined}
          actionLabel="Ajustar saldo de ahorro"
        />
        <BalanceCard
          label="Total"
          icon="trendUp"
          color={COLORS.tasksCreated}
          value={wallet?.totalBalance}
          hint="Disponible + ahorro"
          delay={180}
        />
      </section>

      <GlassCard className="p-5 sm:p-6" delay={240}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:w-96">
            <Segmented options={TABS} value={tab} onChange={setTab} label="Sección de finanzas" />
          </div>

          {tab === "expenses" ? (
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setCategoryModalOpen(true)} className={ghostButton}>
                <Icon name="tag" className="h-4.5 w-4.5" />
                Nueva categoría
              </button>
              <button type="button" onClick={() => setExpenseModal({ open: true, expense: null, kind: "single" })} className={primaryButton}>
                <Icon name="plus" className="h-4.5 w-4.5" />
                Nuevo gasto
              </button>
            </div>
          ) : tab === "subscriptions" ? (
            <button type="button" onClick={() => setExpenseModal({ open: true, expense: null, kind: "subscription" })} className={primaryButton}>
              <Icon name="plus" className="h-4.5 w-4.5" />
              Nueva suscripción
            </button>
          ) : tab === "installments" ? (
            <button type="button" onClick={() => setExpenseModal({ open: true, expense: null, kind: "installments" })} className={primaryButton}>
              <Icon name="plus" className="h-4.5 w-4.5" />
              Nueva compra a cuotas
            </button>
          ) : tab === "credit-cards" ? (
            <button type="button" onClick={() => setCreditCardModal({ open: true, card: null })} className={primaryButton}>
              <Icon name="plus" className="h-4.5 w-4.5" />
              Nueva tarjeta
            </button>
          ) : (
            <button type="button" onClick={() => setIncomeModalOpen(true)} className={primaryButton}>
              <Icon name="plus" className="h-4.5 w-4.5" />
              Registrar ingreso
            </button>
          )}
        </div>

        <div className="mt-6">
          {tab === "expenses" ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Mes anterior"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
                  >
                    <Icon name="chevronLeft" className="h-5 w-5" />
                  </button>
                  <p className="min-w-36 text-center text-sm font-semibold">{monthLabel(period)}</p>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    disabled={isCurrentPeriod}
                    aria-label="Mes siguiente"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <Icon name="chevronRight" className="h-5 w-5" />
                  </button>
                </div>
                {!expensesLoading && expenses.length > 0 && (
                  <p className="text-sm text-white/55">
                    Total del mes <span className="font-semibold text-white">{formatMoney(monthTotal)}</span>
                    {monthIgv > 0 && <span className="ml-2 text-xs">· IGV {formatMoney(monthIgv)}</span>}
                  </p>
                )}
              </div>

              {loading || expensesLoading ? (
                <Skeleton />
              ) : expenses.length === 0 ? (
                <EmptyState
                  icon="receipt"
                  title="Sin gastos en este mes"
                  text="Registra un gasto y se descontará de tu saldo disponible."
                />
              ) : (
                <ExpensesTable
                  expenses={expenses}
                  onEdit={(expense) => setExpenseModal({ open: true, expense, kind: "single" })}
                  onDelete={setToDelete}
                />
              )}
            </>
          ) : tab === "subscriptions" ? (
            loading ? (
              <Skeleton />
            ) : plainSubscriptions.length === 0 ? (
              <EmptyState
                icon="repeat"
                title="Aún no tienes suscripciones"
                text="Registra un gasto que se repite cada mes (Netflix, gimnasio, alquiler...) y se cobrará solo o te lo recordaremos en su fecha."
              />
            ) : (
              <>
                {dueSubscriptions > 0 && (
                  <p className="mb-3 flex items-center gap-2 text-sm text-amber-200">
                    <Icon name="bell" className="h-4 w-4" />
                    Tienes {dueSubscriptions} {dueSubscriptions === 1 ? "cobro" : "cobros"} por confirmar
                  </p>
                )}
                {insufficientSubscriptions > 0 && (
                  <p className="mb-3 flex items-center gap-2 text-sm text-rose-200">
                    <Icon name="alert" className="h-4 w-4" />
                    {insufficientSubscriptions} {insufficientSubscriptions === 1 ? "cobro automático está" : "cobros automáticos están"} sin saldo:
                    se registrará cuando haya saldo disponible
                  </p>
                )}
                <p className="mb-4 text-sm text-white/55">
                  Costo mensual <span className="font-semibold text-white">{formatMoney(monthlySubscriptionCost(plainSubscriptions))}</span>
                </p>
                <SubscriptionsTable
                  subscriptions={plainSubscriptions}
                  busyId={busySubId}
                  onConfirm={setConfirming}
                  onSkip={handleSkipSubscription}
                  onToggleActive={handleToggleSubscription}
                  onEdit={setSubscriptionEditing}
                  onDelete={setSubToDelete}
                />
              </>
            )
          ) : tab === "installments" ? (
            loading ? (
              <Skeleton />
            ) : plans.length === 0 ? (
              <EmptyState
                icon="receipt"
                title="Aún no tienes compras a cuotas"
                text="Registra una compra dividida en cuotas (con o sin intereses) y te mostramos cuánto debes, cuánto pagas de interés y cuándo termina."
              />
            ) : (
              <>
                <div className="mb-6 grid gap-5 sm:grid-cols-3">
                  <BalanceCard
                    label="Deuda en cuotas"
                    icon="receipt"
                    color={COLORS.expense}
                    value={installmentSummary?.remainingDebt}
                    hint={`${installmentSummary?.activePlans ?? 0} ${installmentSummary?.activePlans === 1 ? "compra activa" : "compras activas"}`}
                  />
                  <BalanceCard
                    label="Pagas este mes"
                    icon="calendar"
                    color={COLORS.tasksCreated}
                    value={installmentSummary?.monthTotal}
                    hint={installmentSummary ? `Te falta pagar ${formatMoney(installmentSummary.monthPending)}` : ""}
                  />
                  <BalanceCard
                    label="Intereses por pagar"
                    icon="trendUp"
                    color={COLORS.savings}
                    value={installmentSummary?.remainingInterest}
                    hint={installmentSummary?.remainingInterest == null ? "Escribe el precio al contado para verlo" : "Dentro de lo que te falta pagar"}
                  />
                </div>
                {duePlans > 0 && (
                  <p className="mb-3 flex items-center gap-2 text-sm text-amber-200">
                    <Icon name="bell" className="h-4 w-4" />
                    Tienes {duePlans} {duePlans === 1 ? "cuota" : "cuotas"} por pagar
                  </p>
                )}
                {insufficientPlans > 0 && (
                  <p className="mb-3 flex items-center gap-2 text-sm text-rose-200">
                    <Icon name="alert" className="h-4 w-4" />
                    {insufficientPlans} {insufficientPlans === 1 ? "cuota automática está" : "cuotas automáticas están"} sin saldo: se
                    registrará cuando haya saldo disponible
                  </p>
                )}
                <InstallmentsTable plans={plans} busyId={busySubId} onConfirm={setConfirming} onEdit={setSubscriptionEditing} onDelete={setSubToDelete} />
              </>
            )
          ) : tab === "credit-cards" ? (
            loading ? (
              <Skeleton />
            ) : creditCards.length === 0 ? (
              <EmptyState
                icon="creditCard"
                title="Aún no tienes tarjetas registradas"
                text="Registra tu tarjeta con su línea de crédito y sus fechas de cierre y pago para llevar el control de tus compras."
              />
            ) : (
              <CreditCardsTable
                creditCards={creditCards}
                onOpen={setCardDetail}
                onEdit={(card) => setCreditCardModal({ open: true, card })}
                onDelete={setCardToDelete}
              />
            )
          ) : loading ? (
            <Skeleton />
          ) : incomes.length === 0 ? (
            <EmptyState
              icon="trendUp"
              title="Aún no tienes ingresos"
              text="Registra uno recibido o programa el próximo."
            />
          ) : (
            <>
              {dueCount > 0 && (
                <p className="mb-4 flex items-center gap-2 text-sm text-amber-200">
                  <Icon name="bell" className="h-4 w-4" />
                  Tienes {dueCount} {dueCount === 1 ? "ingreso" : "ingresos"} por confirmar
                </p>
              )}
              <IncomesTable incomes={incomes} today={today} onConfirm={setReceiving} onDelete={setIncomeToDelete} />
            </>
          )}
        </div>
      </GlassCard>

      <ExpenseFormModal
        open={expenseModal.open}
        expense={expenseModal.expense}
        categories={sortedCategories}
        banks={banks}
        creditCards={creditCards}
        available={wallet?.spendableBalance ?? 0}
        startKind={expenseModal.kind}
        onSubmit={handleSaveExpense}
        onCreateCategory={handleCreateCategory}
        onCreateBank={handleCreateBank}
        onCreateCreditCard={handleCreateCreditCard}
        onClose={() => setExpenseModal((m) => ({ ...m, open: false }))}
      />

      <CategoryFormModal
        open={categoryModalOpen}
        onSubmit={handleCreateCategory}
        onClose={() => setCategoryModalOpen(false)}
      />

      <IncomeFormModal
        open={incomeModalOpen}
        banks={banks}
        onSubmit={handleCreateIncome}
        onCreateBank={handleCreateBank}
        onClose={() => setIncomeModalOpen(false)}
      />

      <ReceiveIncomeModal income={receiving} onConfirm={handleReceiveIncome} onClose={() => setReceiving(null)} />

      <SavingsAdjustModal
        open={savingsModalOpen}
        wallet={wallet}
        onSubmit={handleSetSavings}
        onClose={() => setSavingsModalOpen(false)}
      />

      <TransferModal
        open={transferModalOpen}
        wallet={wallet}
        onSubmit={handleTransfer}
        onClose={() => setTransferModalOpen(false)}
      />

      <SubscriptionFormModal
        subscription={subscriptionEditing}
        categories={sortedCategories}
        banks={banks}
        creditCards={creditCards}
        onCreateBank={handleCreateBank}
        onCreateCreditCard={handleCreateCreditCard}
        onSubmit={handleUpdateSubscription}
        onClose={() => setSubscriptionEditing(null)}
      />

      <ConfirmSubscriptionModal
        subscription={confirming}
        onConfirm={handleConfirmSubscription}
        onClose={() => setConfirming(null)}
      />

      <CreditCardFormModal
        open={creditCardModal.open}
        card={creditCardModal.card}
        banks={banks}
        onSubmit={creditCardModal.card ? handleUpdateCreditCard : handleCreateCreditCard}
        onCreateBank={handleCreateBank}
        onClose={() => setCreditCardModal((m) => ({ ...m, open: false }))}
      />

      <CreditCardDetailModal
        key={cardDetail?.id ?? "closed"}
        card={cardDetail}
        wallet={wallet}
        version={dataVersion}
        onPay={handlePayCreditCard}
        onEdit={(expense) => setExpenseModal({ open: true, expense, kind: "single" })}
        onDelete={setToDelete}
        onClose={() => setCardDetail(null)}
      />

      <ConfirmModal
        open={cardToDelete != null}
        title="Eliminar tarjeta"
        message={cardToDelete ? `¿Eliminar la tarjeta "${cardToDelete.name}"? Los gastos y cuotas que ya registró con ella se conservan, sin tarjeta.` : ""}
        irreversible
        loading={deletingCard}
        onConfirm={handleDeleteCreditCard}
        onClose={() => !deletingCard && setCardToDelete(null)}
      />

      <ConfirmModal
        open={incomeToDelete != null}
        title="Eliminar ingreso"
        message={incomeToDelete ? incomeDeleteMessage(incomeToDelete) : ""}
        irreversible
        loading={deletingIncome}
        onConfirm={handleDeleteIncome}
        onClose={() => !deletingIncome && setIncomeToDelete(null)}
      />

      <ConfirmModal
        open={subToDelete != null}
        title={subToDelete?.totalInstallments != null ? "Eliminar compra a cuotas" : "Eliminar suscripción"}
        message={
          subToDelete
            ? subToDelete.totalInstallments != null
              ? `¿Eliminar la compra a cuotas "${subToDelete.description}"? Dejarán de registrarse las cuotas que faltan (${formatMoney(subToDelete.remainingDebt)}); los gastos que ya registró se conservan.`
              : `¿Eliminar la suscripción "${subToDelete.description}"? Dejará de cobrarse; los gastos que ya registró se conservan.`
            : ""
        }
        irreversible
        loading={deletingSub}
        onConfirm={handleDeleteSubscription}
        onClose={() => !deletingSub && setSubToDelete(null)}
      />

      <ConfirmModal
        open={toDelete != null}
        title="Eliminar gasto"
        message={
          toDelete
            ? `¿Eliminar "${toDelete.description}" (${formatMoney(toDelete.grossAmount)}, ${formatDate(toDelete.expenseDate)})? ${
                toDelete.isImported ? "Viene de un estado de cuenta importado: tu saldo no cambia." : "Ese monto volverá a tu saldo disponible."
              }`
            : ""
        }
        irreversible
        loading={deleting}
        onConfirm={handleDeleteExpense}
        onClose={() => !deleting && setToDelete(null)}
      />
    </div>
  )
}

export default FinanceView
