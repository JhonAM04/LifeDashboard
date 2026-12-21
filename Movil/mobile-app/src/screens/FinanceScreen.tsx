import { useCallback, useEffect, useMemo, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"
import Button from "../components/Button"
import ConfirmSheet from "../components/ConfirmSheet"
import BalanceCard from "../components/finance/BalanceCard"
import CategorySheet from "../components/finance/CategorySheet"
import CreditCardDetailSheet from "../components/finance/CreditCardDetailSheet"
import CreditCardRow from "../components/finance/CreditCardRow"
import CreditCardSheet, { CreditCardValues } from "../components/finance/CreditCardSheet"
import ExpenseFormSheet, { ExpenseKind, ExpenseValues } from "../components/finance/ExpenseFormSheet"
import ExpenseRow from "../components/finance/ExpenseRow"
import InstallmentRow from "../components/finance/InstallmentRow"
import IncomeFormSheet, { IncomeValues } from "../components/finance/IncomeFormSheet"
import IncomeRow from "../components/finance/IncomeRow"
import ConfirmSubscriptionSheet from "../components/finance/ConfirmSubscriptionSheet"
import SubscriptionFormSheet, { SubscriptionValues } from "../components/finance/SubscriptionFormSheet"
import SubscriptionRow from "../components/finance/SubscriptionRow"
import ReceiveIncomeSheet from "../components/finance/ReceiveIncomeSheet"
import SavingsAdjustSheet from "../components/finance/SavingsAdjustSheet"
import TransferSheet, { TransferValues } from "../components/finance/TransferSheet"
import GlassCard from "../components/GlassCard"
import Icon, { IconName } from "../components/Icon"
import Screen from "../components/Screen"
import Segmented from "../components/Segmented"
import Skeleton from "../components/Skeleton"
import useApi from "../Hooks/UseApi"
import { notify } from "../Platform/notify"
import useLast from "../state/useLast"
import { monthName } from "../Utils/Dashboard"
import { todayString } from "../Utils/Dates"
import { on } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT, chargeDayText, incomeDeleteMessage, monthlySubscriptionCost, typedAmountText } from "../Utils/Finance"
import { formatDate, formatMoney } from "../Utils/Format"
import { chartColors, colors, fontSize } from "../theme"
import type { Bank, Category, CreditCard, Expense, Income, InstallmentsSummary, Subscription, Wallet } from "../types/api"
import Text from "../components/AppText"

type Tab = "expenses" | "incomes" | "subscriptions" | "installments" | "credit-cards"
type Period = { month: number; year: number }

const TABS: { value: Tab; label: string }[] = [
  { value: "expenses", label: "Gastos" },
  { value: "incomes", label: "Ingresos" },
  { value: "subscriptions", label: "Suscripciones" },
  { value: "installments", label: "Cuotas" },
  { value: "credit-cards", label: "Tarjetas" },
]

const currentPeriod = (): Period => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

const monthLabel = ({ month, year }: Period) => {
  const name = monthName(month)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

const EmptyState = ({ icon, title, text }: { icon: IconName; title: string; text: string }) => (
  <View style={styles.empty}>
    <View style={styles.emptyIcon}>
      <Icon name={icon} size={28} color={colors.textSecondary} />
    </View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyText}>{text}</Text>
  </View>
)

const FinanceScreen = () => {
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

  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [creditCards, setCreditCards] = useState<CreditCard[]>([])
  const [incomes, setIncomes] = useState<Income[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [installmentSummary, setInstallmentSummary] = useState<InstallmentsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [expensesLoading, setExpensesLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [tab, setTab] = useState<Tab>("expenses")
  const [period, setPeriod] = useState<Period>(currentPeriod)

  const [expenseModal, setExpenseModal] = useState<{ open: boolean; expense: Expense | null; kind: ExpenseKind }>({ open: false, expense: null, kind: "single" })
  const [incomeModalOpen, setIncomeModalOpen] = useState(false)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [receiving, setReceiving] = useState<Income | null>(null)
  const [savingsModalOpen, setSavingsModalOpen] = useState(false)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Expense | null>(null)
  const [deleting, setDeleting] = useState(false)
  const shownDelete = useLast(toDelete)
  const [subscriptionEditing, setSubscriptionEditing] = useState<Subscription | null>(null)
  const [confirming, setConfirming] = useState<Subscription | null>(null)
  const [incomeToDelete, setIncomeToDelete] = useState<Income | null>(null)
  const [deletingIncome, setDeletingIncome] = useState(false)
  const shownIncomeDelete = useLast(incomeToDelete)
  const [subToDelete, setSubToDelete] = useState<Subscription | null>(null)
  const [deletingSub, setDeletingSub] = useState(false)
  const [busySubId, setBusySubId] = useState<string | null>(null)
  const shownSubDelete = useLast(subToDelete)
  const [creditCardModal, setCreditCardModal] = useState<{ open: boolean; card: CreditCard | null }>({ open: false, card: null })
  const [cardToDelete, setCardToDelete] = useState<CreditCard | null>(null)
  const [deletingCard, setDeletingCard] = useState(false)
  const shownCardDelete = useLast(cardToDelete)
  const [cardDetail, setCardDetail] = useState<CreditCard | null>(null)
  const [dataVersion, setDataVersion] = useState(0)

  // Resumen de las compras a cuotas. Es secundario: si falla, la pantalla funciona igual y las tarjetas muestran "—".
  const loadInstallmentSummary = useCallback(
    (): Promise<InstallmentsSummary | null> => apiGetDashboard("installments", { today: todayString() }).catch(() => null),
    [apiGetDashboard],
  )

  // Carga inicial: billetera, categorías e ingresos
  useEffect(() => {
    let cancelled = false

    Promise.all([apiGetWallet(), apiGetCategories(), apiGetIncomes(), apiGetSubscriptions(), loadInstallmentSummary(), apiGetBanks(), apiGetCreditCards()])
      .then(([walletData, categoryData, incomeData, subscriptionData, summaryData, bankData, creditCardData]: [Wallet, Category[], Income[], Subscription[], InstallmentsSummary | null, Bank[], CreditCard[]]) => {
        if (cancelled) return
        setWallet(walletData)
        setCategories(categoryData)
        setBanks(bankData)
        setCreditCards(creditCardData)
        setIncomes(incomeData)
        setSubscriptions(subscriptionData)
        setInstallmentSummary(summaryData)
      })
      .catch((error: unknown) => {
        if (!cancelled) notify.error("No se pudieron cargar tus finanzas", { description: messageOf(error) })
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
      .then((data: Expense[]) => !cancelled && setExpenses(data))
      .catch((error: unknown) => {
        if (!cancelled) notify.error("No se pudieron cargar los gastos", { description: messageOf(error) })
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
      setCardDetail((prev) => (prev ? (creditCardData.find((c: CreditCard) => c.id === prev.id) ?? null) : null))
      // Avisa a la hoja de detalle de tarjeta (si está abierta) que vuelva a pedir sus propios gastos
      setDataVersion((v) => v + 1)
    } catch (error) {
      notify.error("No se pudieron actualizar los datos", { description: messageOf(error) })
    }
  }, [apiGetWallet, apiGetIncomes, apiGetExpenses, apiGetSubscriptions, loadInstallmentSummary, apiGetCreditCards, period])

  const refresh = useCallback(async () => {
    setRefreshing(true)
    await reloadAll()
    setRefreshing(false)
  }, [reloadAll])

  // Un ingreso se confirmó desde el aviso de la raíz de la app
  useEffect(() => on(FINANCE_UPDATED_EVENT, reloadAll), [reloadAll])

  const sortedCategories = useMemo(() => [...categories].sort((a, b) => a.name.localeCompare(b.name, "es")), [categories])

  const today = todayString()
  const now = currentPeriod()
  const isCurrentPeriod = period.month === now.month && period.year === now.year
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

  const shiftMonth = (delta: number) => {
    const date = new Date(period.year, period.month - 1 + delta, 1)
    setExpensesLoading(true)
    setPeriod({ month: date.getMonth() + 1, year: date.getFullYear() })
  }

  // --- Acciones. Cada una avisa del error y lo vuelve a lanzar para que su hoja siga abierta. ---

  const handleCreateCategory = async (name: string): Promise<Category> => {
    try {
      const created: Category = await apiCreateCategory({ name })
      setCategories((list) => [...list, created])
      notify.success("Categoría creada", { description: created.name })
      return created
    } catch (error) {
      notify.error("No se pudo crear la categoría", { description: messageOf(error) })
      throw error
    }
  }

  const handleCreateBank = async (name: string): Promise<Bank> => {
    try {
      const created: Bank = await apiCreateBank({ name })
      setBanks((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name, "es")))
      notify.success("Banco creado", { description: created.name })
      return created
    } catch (error) {
      notify.error("No se pudo crear el banco", { description: messageOf(error) })
      throw error
    }
  }

  // --- Tarjetas de crédito ---

  const sortCards = (list: CreditCard[]) => [...list].sort((a, b) => a.name.localeCompare(b.name, "es"))

  const handleCreateCreditCard = async (values: CreditCardValues): Promise<CreditCard> => {
    try {
      const created: CreditCard = await apiCreateCreditCard(values)
      setCreditCards((list) => sortCards([...list, created]))
      notify.success("Tarjeta creada", { description: created.name })
      return created
    } catch (error) {
      notify.error("No se pudo crear la tarjeta", { description: messageOf(error) })
      throw error
    }
  }

  const handleUpdateCreditCard = async (values: CreditCardValues) => {
    if (!creditCardModal.card) return
    try {
      const updated: CreditCard = await apiUpdateCreditCard(creditCardModal.card.id, values)
      setCreditCards((list) => sortCards(list.map((c) => (c.id === updated.id ? updated : c))))
      notify.success("Tarjeta actualizada", { description: updated.name })
      // Si el nombre cambió, los gastos y suscripciones ya cargados todavía muestran el anterior: se vuelven a pedir
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo guardar la tarjeta", { description: messageOf(error) })
      throw error
    }
  }

  const handleDeleteCreditCard = async () => {
    if (!cardToDelete) return
    setDeletingCard(true)
    try {
      await apiDeleteCreditCard(cardToDelete.id)
      setCreditCards((list) => list.filter((c) => c.id !== cardToDelete.id))
      notify.success("Tarjeta eliminada", { description: "Los gastos y cuotas que ya registró se conservan, sin tarjeta" })
      setCardToDelete(null)
      // Los gastos y suscripciones ya cargados todavía muestran la tarjeta borrada: se vuelven a pedir
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo eliminar la tarjeta", { description: messageOf(error) })
    } finally {
      setDeletingCard(false)
    }
  }

  const handlePayCreditCard = async (amount: number, fromSavings: boolean) => {
    if (!cardDetail) return
    try {
      const updated: CreditCard = await apiPayCreditCard(cardDetail.id, { amount, fromSavings })
      setCreditCards((list) => sortCards(list.map((c) => (c.id === updated.id ? updated : c))))
      setCardDetail(updated)
      notify.success("Pago registrado", { description: `${formatMoney(amount)} · ${updated.name}` })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo pagar la tarjeta", { description: messageOf(error) })
      throw error
    }
  }

  const handleSaveExpense = async (values: ExpenseValues) => {
    if (values.kind !== "single") return handleCreateSubscription(values)

    try {
      if (expenseModal.expense) {
        await apiUpdateExpense(expenseModal.expense.id, values)
        notify.success("Gasto actualizado")
      } else {
        await apiCreateExpense(values)
        notify.success("Gasto registrado", { description: typedAmountText(values.grossAmount, values.currency) })
      }
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo guardar el gasto", { description: messageOf(error) })
      throw error
    }
  }

  // --- Suscripciones y compras a cuotas ---

  // Crea una suscripción o, si values trae totalInstallments, una compra a cuotas
  const handleCreateSubscription = async (values: ExpenseValues) => {
    const isPlan = values.kind === "installments"
    const noun = isPlan ? "Compra a cuotas" : "Suscripción"
    try {
      const created: Subscription = await apiCreateSubscription({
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
        notify.info(`${noun} creada, cobro pendiente`, { description: `${detail}. Tu saldo de hoy no alcanza: se cobrará cuando haya saldo.` })
      } else if (created.status === "due") {
        notify.success(`${noun} creada`, { description: `${detail}. ${isPlan ? "La cuota" : "El primer cobro"} está por confirmar.` })
      } else {
        notify.success(`${noun} creada`, { description: detail })
      }
      await reloadAll()
      setTab(isPlan ? "installments" : "subscriptions")
    } catch (error) {
      notify.error(`No se pudo crear la ${isPlan ? "compra a cuotas" : "suscripción"}`, { description: messageOf(error) })
      throw error
    }
  }

  const handleUpdateSubscription = async (values: SubscriptionValues) => {
    if (!subscriptionEditing) return
    try {
      await apiUpdateSubscription(subscriptionEditing.id, values)
      notify.success(subscriptionEditing.totalInstallments != null ? "Compra a cuotas actualizada" : "Suscripción actualizada")
      await reloadAll()
    } catch (error) {
      notify.error(subscriptionEditing.totalInstallments != null ? "No se pudo guardar la compra a cuotas" : "No se pudo guardar la suscripción", { description: messageOf(error) })
      throw error
    }
  }

  // Confirma el cobro pendiente (o el próximo, si se paga por adelantado) con la fecha en que se pagó
  const handleConfirmSubscription = async (paidDate: string) => {
    if (!confirming) return
    try {
      await apiConfirmSubscription(confirming.id, { dueDate: confirming.nextDueDate, paidDate })
      notify.success("Pago registrado", {
        description: `${confirming.description}${confirming.totalInstallments != null ? ` (cuota ${confirming.installmentsDone + 1}/${confirming.totalInstallments})` : ""} · ${formatMoney(confirming.grossAmount, confirming.currency)}`,
      })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo confirmar el pago", { description: messageOf(error) })
      throw error
    }
  }

  const handleSkipSubscription = async (subscription: Subscription) => {
    setBusySubId(subscription.id)
    try {
      await apiSkipSubscription(subscription.id, subscription.nextDueDate)
      notify.success("Cobro omitido", { description: `${subscription.description} · no se registró ningún gasto` })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo omitir el cobro", { description: messageOf(error) })
    } finally {
      setBusySubId(null)
    }
  }

  const handleToggleSubscription = async (subscription: Subscription) => {
    setBusySubId(subscription.id)
    try {
      await apiSetSubscriptionActive(subscription.id, !subscription.isActive)
      notify.success(subscription.isActive ? "Suscripción pausada" : "Suscripción reanudada", { description: subscription.description })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo cambiar el estado", { description: messageOf(error) })
    } finally {
      setBusySubId(null)
    }
  }

  const handleDeleteSubscription = async () => {
    if (!subToDelete) return
    setDeletingSub(true)
    try {
      await apiDeleteSubscription(subToDelete.id)
      notify.success(subToDelete.totalInstallments != null ? "Compra a cuotas eliminada" : "Suscripción eliminada", { description: "Los gastos que ya registró se conservan" })
      setSubToDelete(null)
      await reloadAll()
    } catch (error) {
      notify.error(subToDelete.totalInstallments != null ? "No se pudo eliminar la compra a cuotas" : "No se pudo eliminar la suscripción", { description: messageOf(error) })
    } finally {
      setDeletingSub(false)
    }
  }

  const handleDeleteExpense = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await apiDeleteExpense(toDelete.id)
      notify.success("Gasto eliminado", {
        description: toDelete.isImported ? "Era un movimiento importado: tu saldo no cambió" : `Se devolvieron ${formatMoney(toDelete.grossAmount)} a tu saldo disponible`,
      })
      setToDelete(null)
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo eliminar el gasto", { description: messageOf(error) })
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteIncome = async () => {
    if (!incomeToDelete) return
    setDeletingIncome(true)
    try {
      await apiDeleteIncome(incomeToDelete.id)
      notify.success("Ingreso eliminado", { description: incomeToDelete.description })
      setIncomeToDelete(null)
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo eliminar el ingreso", { description: messageOf(error) })
    } finally {
      setDeletingIncome(false)
    }
  }

  const handleCreateIncome = async (values: IncomeValues) => {
    try {
      await apiCreateIncome(values)
      notify.success(values.isReceived ? "Ingreso registrado" : "Ingreso programado", {
        description: `${values.description} · ${typedAmountText(values.totalAmount, values.currency)}`,
      })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo registrar el ingreso", { description: messageOf(error) })
      throw error
    }
  }

  const handleReceiveIncome = async (percentage: number, exchangeRate: number | null) => {
    if (!receiving) return
    try {
      const income: Income = await apiReceiveIncome(receiving.id, percentage, exchangeRate)
      notify.success("Ingreso confirmado", { description: `${income.description} · ${formatMoney(income.totalAmount)}` })
      await reloadAll()
    } catch (error) {
      notify.error("No se pudo confirmar el ingreso", { description: messageOf(error) })
      throw error
    }
  }

  // Ajuste manual del ahorro y traspasos: el servidor responde con la billetera ya actualizada.
  const handleSetSavings = async (savingsBalance: number) => {
    try {
      setWallet(await apiSetSavings(savingsBalance))
      notify.success("Ahorro actualizado", { description: formatMoney(savingsBalance) })
    } catch (error) {
      notify.error("No se pudo actualizar el ahorro", { description: messageOf(error) })
      throw error
    }
  }

  const handleTransfer = async (values: TransferValues) => {
    try {
      setWallet(await apiTransferFunds(values))
      notify.success("Traspaso realizado", {
        description: `${formatMoney(values.amount)} · ${values.moveToSpendable ? "Ahorro → Disponible" : "Disponible → Ahorro"}`,
      })
    } catch (error) {
      notify.error("No se pudo traspasar", { description: messageOf(error) })
      throw error
    }
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.text} />}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>Tu billetera</Text>
          <Text style={styles.title}>Finanzas</Text>
        </View>
        <Button title="Traspasar" icon="swap" variant="ghost" compact disabled={!wallet} onPress={() => setTransferModalOpen(true)} />
      </View>

      {/* Saldos: el disponible se mueve con cada gasto; el ahorro solo cambia si lo ajustas o traspasas */}
      <BalanceCard label="Saldo disponible" icon="wallet" color={chartColors.income} value={wallet?.spendableBalance} hint="Se descuenta con cada gasto" />
      <BalanceCard
        label="Ahorro"
        icon="lock"
        color={chartColors.savings}
        value={wallet?.savingsBalance}
        hint="Reservado: toca para ajustarlo"
        onPress={wallet ? () => setSavingsModalOpen(true) : undefined}
        actionLabel="Ajustar saldo de ahorro"
      />
      <BalanceCard label="Total" icon="trendUp" color={chartColors.tasksCreated} value={wallet?.totalBalance} hint="Disponible + ahorro" />

      <GlassCard padding={18}>
        <Segmented options={TABS} value={tab} onChange={setTab} />

        {tab === "expenses" ? (
          <View style={styles.actions}>
            <Button title="Categoría" icon="tag" variant="ghost" compact onPress={() => setCategoryModalOpen(true)} style={styles.action} />
            <Button
              title="Nuevo gasto"
              icon="plus"
              compact
              onPress={() => setExpenseModal({ open: true, expense: null, kind: "single" })}
              style={styles.actionWide}
            />
          </View>
        ) : tab === "subscriptions" ? (
          <Button
            title="Nueva suscripción"
            icon="plus"
            compact
            onPress={() => setExpenseModal({ open: true, expense: null, kind: "subscription" })}
            style={styles.actions}
          />
        ) : tab === "installments" ? (
          <Button
            title="Nueva compra a cuotas"
            icon="plus"
            compact
            onPress={() => setExpenseModal({ open: true, expense: null, kind: "installments" })}
            style={styles.actions}
          />
        ) : tab === "credit-cards" ? (
          <Button title="Nueva tarjeta" icon="plus" compact onPress={() => setCreditCardModal({ open: true, card: null })} style={styles.actions} />
        ) : (
          <Button title="Registrar ingreso" icon="plus" compact onPress={() => setIncomeModalOpen(true)} style={styles.actions} />
        )}

        {tab === "expenses" ? (
          <View style={styles.section}>
            <View style={styles.monthRow}>
              <Pressable onPress={() => shiftMonth(-1)} hitSlop={8} accessibilityLabel="Mes anterior" style={styles.nav}>
                <Icon name="chevronLeft" size={18} color={colors.text} />
              </Pressable>
              <Text style={styles.monthLabel}>{monthLabel(period)}</Text>
              <Pressable
                onPress={() => shiftMonth(1)}
                disabled={isCurrentPeriod}
                hitSlop={8}
                accessibilityLabel="Mes siguiente"
                style={[styles.nav, isCurrentPeriod && styles.navDisabled]}
              >
                <Icon name="chevronRight" size={18} color={colors.text} />
              </Pressable>
            </View>

            {!expensesLoading && expenses.length > 0 && (
              <Text style={styles.total}>
                {"Total del mes "}
                <Text style={styles.totalStrong}>{formatMoney(monthTotal)}</Text>
                {monthIgv > 0 ? <Text style={styles.totalFaint}>{`  ·  IGV ${formatMoney(monthIgv)}`}</Text> : null}
              </Text>
            )}

            {loading || expensesLoading ? (
              <View style={styles.skeletons}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} height={64} borderRadius={14} />
                ))}
              </View>
            ) : expenses.length === 0 ? (
              <EmptyState icon="receipt" title="Sin gastos en este mes" text="Registra un gasto y se descontará de tu saldo disponible." />
            ) : (
              <View style={styles.list}>
                {expenses.map((expense) => (
                  <ExpenseRow key={expense.id} expense={expense} onEdit={(e) => setExpenseModal({ open: true, expense: e, kind: "single" })} onDelete={setToDelete} />
                ))}
              </View>
            )}
          </View>
        ) : tab === "subscriptions" ? (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.skeletons}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} height={110} borderRadius={14} />
                ))}
              </View>
            ) : plainSubscriptions.length === 0 ? (
              <EmptyState
                icon="repeat"
                title="Aún no tienes suscripciones"
                text="Registra un gasto que se repite cada mes (Netflix, gimnasio, alquiler...) y se cobrará solo o te lo recordaremos en su fecha."
              />
            ) : (
              <>
                {dueSubscriptions > 0 && (
                  <View style={styles.due}>
                    <Icon name="bell" size={16} color={colors.amberSoft} />
                    <Text style={styles.dueText}>{`Tienes ${dueSubscriptions} ${dueSubscriptions === 1 ? "cobro" : "cobros"} por confirmar`}</Text>
                  </View>
                )}
                {insufficientSubscriptions > 0 && (
                  <View style={styles.due}>
                    <Icon name="alert" size={16} color={colors.roseSoft} />
                    <Text style={styles.insufficientText}>
                      {`${insufficientSubscriptions} ${insufficientSubscriptions === 1 ? "cobro automático está" : "cobros automáticos están"} sin saldo: se registrará cuando haya saldo disponible`}
                    </Text>
                  </View>
                )}
                <Text style={styles.total}>
                  {"Costo mensual "}
                  <Text style={styles.totalStrong}>{formatMoney(monthlySubscriptionCost(plainSubscriptions))}</Text>
                </Text>
                <View style={styles.list}>
                  {plainSubscriptions.map((subscription) => (
                    <SubscriptionRow
                      key={subscription.id}
                      subscription={subscription}
                      busy={busySubId === subscription.id}
                      onConfirm={setConfirming}
                      onSkip={handleSkipSubscription}
                      onToggleActive={handleToggleSubscription}
                      onEdit={setSubscriptionEditing}
                      onDelete={setSubToDelete}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        ) : tab === "installments" ? (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.skeletons}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} height={150} borderRadius={14} />
                ))}
              </View>
            ) : plans.length === 0 ? (
              <EmptyState
                icon="receipt"
                title="Aún no tienes compras a cuotas"
                text="Registra una compra dividida en cuotas (con o sin intereses) y te mostramos cuánto debes, cuánto pagas de interés y cuándo termina."
              />
            ) : (
              <>
                <View style={styles.summary}>
                  <BalanceCard
                    label="Deuda en cuotas"
                    icon="receipt"
                    color={chartColors.expense}
                    value={installmentSummary?.remainingDebt}
                    hint={`${installmentSummary?.activePlans ?? 0} ${installmentSummary?.activePlans === 1 ? "compra activa" : "compras activas"}`}
                  />
                  <BalanceCard
                    label="Pagas este mes"
                    icon="calendar"
                    color={chartColors.tasksCreated}
                    value={installmentSummary?.monthTotal}
                    hint={installmentSummary ? `Te falta pagar ${formatMoney(installmentSummary.monthPending)}` : ""}
                  />
                  <BalanceCard
                    label="Intereses por pagar"
                    icon="trendUp"
                    color={chartColors.savings}
                    value={installmentSummary?.remainingInterest}
                    hint={installmentSummary?.remainingInterest == null ? "Escribe el precio al contado para verlo" : "Dentro de lo que te falta pagar"}
                  />
                </View>
                {duePlans > 0 && (
                  <View style={styles.due}>
                    <Icon name="bell" size={16} color={colors.amberSoft} />
                    <Text style={styles.dueText}>{`Tienes ${duePlans} ${duePlans === 1 ? "cuota" : "cuotas"} por pagar`}</Text>
                  </View>
                )}
                {insufficientPlans > 0 && (
                  <View style={styles.due}>
                    <Icon name="alert" size={16} color={colors.roseSoft} />
                    <Text style={styles.insufficientText}>
                      {`${insufficientPlans} ${insufficientPlans === 1 ? "cuota automática está" : "cuotas automáticas están"} sin saldo: se registrará cuando haya saldo disponible`}
                    </Text>
                  </View>
                )}
                <View style={styles.list}>
                  {plans.map((plan) => (
                    <InstallmentRow
                      key={plan.id}
                      plan={plan}
                      busy={busySubId === plan.id}
                      onConfirm={setConfirming}
                      onEdit={setSubscriptionEditing}
                      onDelete={setSubToDelete}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        ) : tab === "credit-cards" ? (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.skeletons}>
                {[0, 1].map((i) => (
                  <Skeleton key={i} height={120} borderRadius={14} />
                ))}
              </View>
            ) : creditCards.length === 0 ? (
              <EmptyState
                icon="creditCard"
                title="Aún no tienes tarjetas registradas"
                text="Registra tu tarjeta con su línea de crédito y sus fechas de cierre y pago para llevar el control de tus compras."
              />
            ) : (
              <View style={styles.list}>
                {creditCards.map((card) => (
                  <CreditCardRow key={card.id} card={card} onOpen={setCardDetail} onEdit={(c) => setCreditCardModal({ open: true, card: c })} onDelete={setCardToDelete} />
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.section}>
            {loading ? (
              <View style={styles.skeletons}>
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} height={64} borderRadius={14} />
                ))}
              </View>
            ) : incomes.length === 0 ? (
              <EmptyState icon="trendUp" title="Aún no tienes ingresos" text="Registra uno recibido o programa el próximo." />
            ) : (
              <>
                {dueCount > 0 && (
                  <View style={styles.due}>
                    <Icon name="bell" size={16} color={colors.amberSoft} />
                    <Text style={styles.dueText}>{`Tienes ${dueCount} ${dueCount === 1 ? "ingreso" : "ingresos"} por confirmar`}</Text>
                  </View>
                )}
                <View style={styles.list}>
                  {incomes.map((income) => (
                    <IncomeRow key={income.id} income={income} today={today} onConfirm={setReceiving} onDelete={setIncomeToDelete} />
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </GlassCard>

      <CategorySheet open={categoryModalOpen} onSubmit={handleCreateCategory} onClose={() => setCategoryModalOpen(false)} />

      <IncomeFormSheet open={incomeModalOpen} banks={banks} onSubmit={handleCreateIncome} onCreateBank={handleCreateBank} onClose={() => setIncomeModalOpen(false)} />

      <ReceiveIncomeSheet income={receiving} onConfirm={handleReceiveIncome} onClose={() => setReceiving(null)} />

      <SavingsAdjustSheet open={savingsModalOpen} wallet={wallet} onSubmit={handleSetSavings} onClose={() => setSavingsModalOpen(false)} />

      <TransferSheet open={transferModalOpen} wallet={wallet} onSubmit={handleTransfer} onClose={() => setTransferModalOpen(false)} />

      <SubscriptionFormSheet
        subscription={subscriptionEditing}
        categories={sortedCategories}
        banks={banks}
        creditCards={creditCards}
        onSubmit={handleUpdateSubscription}
        onCreateCategory={handleCreateCategory}
        onCreateBank={handleCreateBank}
        onCreateCreditCard={handleCreateCreditCard}
        onClose={() => setSubscriptionEditing(null)}
      />

      <ConfirmSubscriptionSheet subscription={confirming} onConfirm={handleConfirmSubscription} onClose={() => setConfirming(null)} />

      <CreditCardSheet
        open={creditCardModal.open}
        card={creditCardModal.card}
        banks={banks}
        onSubmit={creditCardModal.card ? handleUpdateCreditCard : handleCreateCreditCard}
        onCreateBank={handleCreateBank}
        onClose={() => setCreditCardModal((m) => ({ ...m, open: false }))}
      />

      <CreditCardDetailSheet
        card={cardDetail}
        version={dataVersion}
        spendable={wallet?.spendableBalance ?? 0}
        savings={wallet?.savingsBalance ?? 0}
        onEdit={(expense) => setExpenseModal({ open: true, expense, kind: "single" })}
        onDelete={setToDelete}
        onPay={handlePayCreditCard}
        onClose={() => setCardDetail(null)}
      />

      {/* Va después de CreditCardDetailSheet: se puede abrir desde dentro de ese detalle (editar un gasto de la tarjeta) y
          debe quedar por encima en la pila de hojas abiertas. */}
      <ExpenseFormSheet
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

      <ConfirmSheet
        open={cardToDelete != null}
        title="Eliminar tarjeta"
        message={shownCardDelete ? `¿Eliminar la tarjeta "${shownCardDelete.name}"? Los gastos y cuotas que ya registró con ella se conservan, sin tarjeta.` : ""}
        irreversible
        loading={deletingCard}
        onConfirm={handleDeleteCreditCard}
        onClose={() => !deletingCard && setCardToDelete(null)}
      />

      <ConfirmSheet
        open={incomeToDelete != null}
        title="Eliminar ingreso"
        message={shownIncomeDelete ? incomeDeleteMessage(shownIncomeDelete) : ""}
        irreversible
        loading={deletingIncome}
        onConfirm={handleDeleteIncome}
        onClose={() => !deletingIncome && setIncomeToDelete(null)}
      />

      <ConfirmSheet
        open={subToDelete != null}
        title={shownSubDelete?.totalInstallments != null ? "Eliminar compra a cuotas" : "Eliminar suscripción"}
        message={
          shownSubDelete
            ? shownSubDelete.totalInstallments != null
              ? `¿Eliminar la compra a cuotas "${shownSubDelete.description}"? Dejarán de registrarse las cuotas que faltan (${formatMoney(shownSubDelete.remainingDebt)}); los gastos que ya registró se conservan.`
              : `¿Eliminar la suscripción "${shownSubDelete.description}"? Dejará de cobrarse; los gastos que ya registró se conservan.`
            : ""
        }
        irreversible
        loading={deletingSub}
        onConfirm={handleDeleteSubscription}
        onClose={() => !deletingSub && setSubToDelete(null)}
      />

      <ConfirmSheet
        open={toDelete != null}
        title="Eliminar gasto"
        message={
          shownDelete
            ? `¿Eliminar "${shownDelete.description}" (${formatMoney(shownDelete.grossAmount)}, ${formatDate(shownDelete.expenseDate)})? ${
                shownDelete.isImported ? "Viene de un estado de cuenta importado: tu saldo no cambia." : "Ese monto volverá a tu saldo disponible."
              }`
            : ""
        }
        irreversible
        loading={deleting}
        onConfirm={handleDeleteExpense}
        onClose={() => !deleting && setToDelete(null)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
  action: { flex: 1 },
  actionWide: { flex: 1.4 },
  section: { marginTop: 16 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  monthLabel: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  nav: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glassSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  navDisabled: { opacity: 0.3 },
  total: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 12 },
  totalStrong: { color: colors.text, fontWeight: "700" },
  totalFaint: { color: colors.textFaint, fontSize: fontSize.xs },
  list: { marginTop: 4 },
  summary: { gap: 12, marginBottom: 8 },
  skeletons: { gap: 10, marginTop: 14 },
  empty: { alignItems: "center", paddingVertical: 28 },
  emptyIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  emptyTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700", marginTop: 14, textAlign: "center" },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4, textAlign: "center" },
  due: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  dueText: { color: colors.amberSoft, fontSize: fontSize.sm },
  insufficientText: { color: colors.roseSoft, fontSize: fontSize.sm, flex: 1 },
})

export default FinanceScreen
