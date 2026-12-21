import { Pressable, StyleSheet, View } from "react-native"
import { formatDate, formatMoney } from "../../Utils/Format"
import { originalAmountText } from "../../Utils/Import"
import { isInstallmentExpense } from "../../Utils/Installments"
import { colors, fontSize } from "../../theme"
import type { Expense } from "../../types/api"
import Icon from "../Icon"
import Text from "../AppText"

type Props = {
  expense: Expense
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
}

// Un gasto: descripción y monto arriba; categoría, fecha e IGV debajo; editar y eliminar a la derecha.
const ExpenseRow = ({ expense, onEdit, onDelete }: Props) => (
  <View style={styles.row}>
    <View style={styles.main}>
      <View style={styles.top}>
        <Text style={styles.description} numberOfLines={2}>
          {expense.description || "—"}
        </Text>
        <Text style={styles.amount}>{formatMoney(expense.grossAmount)}</Text>
      </View>

      <View style={styles.meta}>
        <View style={styles.category}>
          <Icon name="tag" size={11} color={colors.textSecondary} />
          <Text style={styles.categoryText}>{expense.categoryName}</Text>
        </View>
        <Text style={styles.metaText}>{formatDate(expense.expenseDate)}</Text>
        {expense.calculateIgv && <Text style={styles.metaFaint}>{`IGV ${formatMoney(expense.igvAmount)}`}</Text>}
        {!!expense.subscriptionId && (
          <View style={styles.subscription}>
            <Icon name="repeat" size={12} color={colors.violetSoft} />
            <Text style={styles.subscriptionText}>{isInstallmentExpense(expense) ? "Cuota" : "Suscripción"}</Text>
          </View>
        )}
        {!!expense.bankName && (
          <View style={styles.subscription}>
            <Icon name="bank" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{expense.bankName}</Text>
          </View>
        )}
        {!!expense.creditCardName && (
          <View style={styles.subscription}>
            <Icon name="creditCard" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{expense.creditCardName}</Text>
          </View>
        )}
        {!!expense.isImported && <Text style={styles.metaFaint}>Importado</Text>}
      </View>
      {!!originalAmountText(expense) && <Text style={styles.original}>{originalAmountText(expense)}</Text>}
    </View>

    <View style={styles.actions}>
      <Pressable onPress={() => onEdit(expense)} hitSlop={6} accessibilityLabel={`Editar: ${expense.description}`} style={styles.iconButton}>
        <Icon name="edit" size={18} color={colors.textSecondary} />
      </Pressable>
      <Pressable onPress={() => onDelete(expense)} hitSlop={6} accessibilityLabel={`Eliminar: ${expense.description}`} style={styles.iconButton}>
        <Icon name="trash" size={18} color={colors.roseSoft} />
      </Pressable>
    </View>
  </View>
)

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  main: { flex: 1, gap: 8 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  description: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600", lineHeight: 20 },
  amount: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 6 },
  category: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  categoryText: { color: "rgba(255,255,255,0.75)", fontSize: fontSize.xs },
  metaText: { color: colors.textSecondary, fontSize: fontSize.xs },
  metaFaint: { color: colors.textFaint, fontSize: fontSize.xs },
  subscription: { flexDirection: "row", alignItems: "center", gap: 4 },
  subscriptionText: { color: colors.violetSoft, fontSize: fontSize.xs },
  bankText: { color: colors.cyan, fontSize: fontSize.xs },
  original: { color: colors.amberSoft, fontSize: fontSize.xs },
  actions: { flexDirection: "row", marginRight: -6 },
  iconButton: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
})

export default ExpenseRow
