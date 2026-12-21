import { Pressable, StyleSheet, View } from "react-native"
import { formatDate, formatMoney } from "../../Utils/Format"
import { originalAmountText } from "../../Utils/Import"
import { colors, fontSize } from "../../theme"
import type { Income } from "../../types/api"
import Button from "../Button"
import Icon, { IconName } from "../Icon"
import Text from "../AppText"

type Status = "received" | "due" | "scheduled"

type Props = {
  income: Income
  today: string
  onConfirm: (income: Income) => void
  onDelete: (income: Income) => void
}

// Recibido, programado (fecha futura) o por confirmar (llegó la fecha y falta repartirlo).
const getStatus = (income: Income, today: string): Status => {
  if (income.isReceived) return "received"
  return income.incomeDate <= today ? "due" : "scheduled"
}

const STATUS: Record<Status, { label: string; icon: IconName; color: string; border: string; fill: string }> = {
  received: { label: "Recibido", icon: "check", color: "#a7f3d0", border: "rgba(110,231,183,0.3)", fill: "rgba(16,185,129,0.15)" },
  due: { label: "Por confirmar", icon: "bell", color: "#fde68a", border: "rgba(252,211,77,0.3)", fill: "rgba(250,178,25,0.15)" },
  scheduled: { label: "Programado", icon: "clock", color: "rgba(255,255,255,0.7)", border: "rgba(255,255,255,0.2)", fill: "rgba(255,255,255,0.05)" },
}

// Un ingreso: descripción y total arriba; fecha y estado debajo; el reparto si ya se recibió, o el botón para confirmarlo.
const IncomeRow = ({ income, today, onConfirm, onDelete }: Props) => {
  const status = getStatus(income, today)
  const look = STATUS[status]

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <Text style={styles.description} numberOfLines={2}>
          {income.description}
        </Text>
        <Text style={styles.amount}>{formatMoney(income.totalAmount)}</Text>
      </View>

      <View style={styles.meta}>
        <View style={styles.date}>
          <Icon name="calendar" size={14} color={colors.textMuted} />
          <Text style={styles.metaText}>{formatDate(income.incomeDate)}</Text>
        </View>
        <View style={[styles.pill, { borderColor: look.border, backgroundColor: look.fill }]}>
          <Icon name={look.icon} size={12} color={look.color} />
          <Text style={[styles.pillText, { color: look.color }]}>{look.label}</Text>
        </View>
        {!!income.bankName && (
          <View style={styles.date}>
            <Icon name="bank" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{income.bankName}</Text>
          </View>
        )}
        {!!income.isImported && <Text style={styles.imported}>Importado</Text>}
      </View>
      {!!originalAmountText(income) && <Text style={styles.original}>{originalAmountText(income)}</Text>}

      {income.isReceived && (
        <Text style={styles.split}>
          {`Ahorro ${formatMoney(income.savingsAmount)} (${income.savingsPercentage} %) · Para gastos ${formatMoney(income.spendableAmount)}`}
        </Text>
      )}

      <View style={styles.actions}>
        {status === "due" && <Button title="Confirmar" compact onPress={() => onConfirm(income)} style={styles.confirm} />}
        <Pressable onPress={() => onDelete(income)} hitSlop={6} accessibilityLabel={`Eliminar: ${income.description}`} style={styles.iconButton}>
          <Icon name="trash" size={18} color={colors.roseSoft} />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  description: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600", lineHeight: 20 },
  amount: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6 },
  date: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { color: colors.textSecondary, fontSize: fontSize.xs },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 2 },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  split: { color: colors.textMuted, fontSize: fontSize.xs, lineHeight: 17 },
  bankText: { color: colors.cyan, fontSize: fontSize.xs },
  imported: { color: colors.textFaint, fontSize: fontSize.xs },
  original: { color: colors.amberSoft, fontSize: fontSize.xs },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  confirm: { flex: 1, maxWidth: 170 },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginLeft: "auto", marginRight: -6 },
})

export default IncomeRow
