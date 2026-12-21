import { useEffect, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import useApi from "../../Hooks/UseApi"
import { notify } from "../../Platform/notify"
import useLast from "../../state/useLast"
import { monthName } from "../../Utils/Dashboard"
import { formatMoney } from "../../Utils/Format"
import { colors, fontSize, radius } from "../../theme"
import type { CreditCard, Expense } from "../../types/api"
import Button from "../Button"
import Icon from "../Icon"
import MoneyField from "../MoneyField"
import Segmented from "../Segmented"
import Sheet from "../Sheet"
import Skeleton from "../Skeleton"
import ExpenseRow from "./ExpenseRow"
import Text from "../AppText"

type Period = { month: number; year: number }

const currentPeriod = (): Period => {
  const now = new Date()
  return { month: now.getMonth() + 1, year: now.getFullYear() }
}

const monthLabel = ({ month, year }: Period) => {
  const name = monthName(month)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

const SOURCES: { value: "spendable" | "savings"; label: string }[] = [
  { value: "spendable", label: "Disponible" },
  { value: "savings", label: "Ahorro" },
]

type Props = {
  // null cierra la hoja
  card: CreditCard | null
  // Cambia cada vez que se recargan las finanzas (ej. al editar o eliminar un gasto desde aquí mismo): fuerza a pedir los gastos de nuevo
  version: number
  spendable: number
  savings: number
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
  onPay: (amount: number, fromSavings: boolean) => Promise<void>
  onClose: () => void
}

// Qué se gastó con esta tarjeta mes a mes, cuánto se debe en total, y la opción de pagar (todo o un monto parcial, como el
// pago mínimo que indique el banco) desde el saldo disponible o el ahorro.
const CreditCardDetailSheet = ({ card, version, spendable, savings, onEdit, onDelete, onPay, onClose }: Props) => {
  const { apiGetExpenses } = useApi()
  const shown = useLast(card)
  const [period, setPeriod] = useState<Period>(currentPeriod)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [payAmount, setPayAmount] = useState("")
  const [paySource, setPaySource] = useState<"spendable" | "savings">("spendable")
  const [paying, setPaying] = useState(false)

  useEffect(() => {
    if (!shown) return
    let cancelled = false
    apiGetExpenses(period)
      .then((data: Expense[]) => !cancelled && setExpenses(data.filter((e) => e.creditCardId === shown.id)))
      .catch((error: unknown) => !cancelled && notify.error("No se pudieron cargar los gastos de la tarjeta", { description: messageOf(error) }))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // version cambia cada vez que se recargan las finanzas desde la pantalla (ej. al editar un gasto desde aquí)
  }, [apiGetExpenses, shown, period, version])

  if (!shown) return null

  const now = currentPeriod()
  const isCurrentPeriod = period.month === now.month && period.year === now.year
  const shiftMonth = (delta: number) => {
    const date = new Date(period.year, period.month - 1 + delta, 1)
    setLoading(true)
    setPeriod({ month: date.getMonth() + 1, year: date.getFullYear() })
  }

  const monthTotal = expenses.reduce((sum, e) => sum + e.grossAmount, 0)
  const source = paySource === "savings" ? savings : spendable
  const amount = Number(payAmount)
  const amountValid = Number.isFinite(amount) && amount > 0 && amount <= shown.balance && amount <= source

  const handlePay = async (value: number) => {
    setPaying(true)
    try {
      await onPay(value, paySource === "savings")
      setPayAmount("")
    } catch {
      // onPay ya avisó el error
    } finally {
      setPaying(false)
    }
  }

  return (
    <Sheet open={card != null} onClose={onClose} title={shown.name} description={shown.bankName ?? "Tarjeta de crédito"}>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Debes</Text>
          <Text style={styles.statValue}>{formatMoney(shown.balance, shown.currency)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Línea disponible</Text>
          <Text style={styles.statValue}>{formatMoney(shown.available, shown.currency)}</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Línea de crédito</Text>
          <Text style={styles.statValue}>{formatMoney(shown.creditLine, shown.currency)}</Text>
        </View>
      </View>

      {shown.balance > 0 && (
        <View style={styles.payBox}>
          <Text style={styles.payTitle}>Pagar tarjeta</Text>
          <Text style={styles.label}>Desde</Text>
          <Segmented options={SOURCES} value={paySource} onChange={setPaySource} />
          <MoneyField label="Monto" value={payAmount} onChangeText={setPayAmount} />
          <View style={styles.payActions}>
            <Button title={paying ? "Pagando..." : "Pagar"} compact disabled={paying || !amountValid} onPress={() => handlePay(amount)} style={styles.payAction} />
            <Button
              title={`Pagar todo (${formatMoney(shown.balance, shown.currency)})`}
              variant="ghost"
              compact
              disabled={paying || shown.balance > source}
              onPress={() => handlePay(shown.balance)}
              style={styles.payAction}
            />
          </View>
          <Text style={styles.payHint}>
            {`Tienes ${formatMoney(source, shown.currency)} ${paySource === "savings" ? "ahorrados" : "disponibles"}. Escribe cualquier monto (por ejemplo, el pago mínimo que te indique el banco) o paga todo de una vez.`}
          </Text>
        </View>
      )}

      <View>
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

        {!loading && expenses.length > 0 && (
          <Text style={styles.total}>
            {"Gastado este mes "}
            <Text style={styles.totalStrong}>{formatMoney(monthTotal)}</Text>
          </Text>
        )}

        {loading ? (
          <View style={styles.skeletons}>
            {[0, 1].map((i) => (
              <Skeleton key={i} height={64} borderRadius={14} />
            ))}
          </View>
        ) : expenses.length === 0 ? (
          <Text style={styles.empty}>No hay gastos con esta tarjeta en este mes.</Text>
        ) : (
          <View style={styles.list}>
            {expenses.map((expense) => (
              <ExpenseRow key={expense.id} expense={expense} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </View>
        )}
      </View>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  stats: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, gap: 4, borderRadius: radius.field, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.glassSoft, padding: 12 },
  statLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  statValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "800" },
  payBox: { gap: 10, borderRadius: radius.field, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.glassSoft, padding: 14 },
  payTitle: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  payActions: { flexDirection: "row", gap: 10 },
  payAction: { flex: 1 },
  payHint: { color: colors.textMuted, fontSize: fontSize.xs, lineHeight: 17 },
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
  skeletons: { gap: 10, marginTop: 14 },
  empty: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: "center", paddingVertical: 20 },
  list: { marginTop: 4 },
})

export default CreditCardDetailSheet
