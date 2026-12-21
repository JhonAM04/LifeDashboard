import { Pressable, StyleSheet, View } from "react-native"
import { formatMoney } from "../../Utils/Format"
import { colors, fontSize } from "../../theme"
import type { CreditCard } from "../../types/api"
import Icon from "../Icon"
import Text from "../AppText"

type Props = {
  card: CreditCard
  onOpen: (card: CreditCard) => void
  onEdit: (card: CreditCard) => void
  onDelete: (card: CreditCard) => void
}

// Una tarjeta de crédito: nombre y banco emisor arriba; cuánto debes, destacado; línea disponible y fechas de cierre/pago debajo.
// Tocar el nombre abre el detalle (qué se gastó con ella y la opción de pagarla); editar y eliminar van aparte.
const CreditCardRow = ({ card, onOpen, onEdit, onDelete }: Props) => (
  <View style={styles.row}>
    <Pressable onPress={() => onOpen(card)} style={styles.main} accessibilityRole="button" accessibilityLabel={`Ver detalle de ${card.name}`}>
      <View style={styles.nameRow}>
        <Icon name="creditCard" size={16} color={colors.textSecondary} />
        <Text style={styles.name} numberOfLines={1}>
          {card.name}
        </Text>
      </View>

      {!!card.bankName && (
        <View style={styles.bankPill}>
          <Icon name="bank" size={12} color={colors.cyan} />
          <Text style={styles.bankText}>{card.bankName}</Text>
        </View>
      )}

      <View style={styles.debtRow}>
        <Text style={styles.debtLabel}>Debes</Text>
        <Text style={styles.debt}>{formatMoney(card.balance, card.currency)}</Text>
      </View>

      <Text style={styles.metaText}>{`Línea disponible ${formatMoney(card.available, card.currency)} de ${formatMoney(card.creditLine, card.currency)}`}</Text>
      <Text style={styles.metaText}>{`Cierre día ${card.closingDay} · Pago día ${card.dueDay}`}</Text>
    </Pressable>

    <View style={styles.actions}>
      <Pressable onPress={() => onEdit(card)} hitSlop={6} accessibilityLabel={`Editar: ${card.name}`} style={styles.iconButton}>
        <Icon name="edit" size={18} color={colors.textSecondary} />
      </Pressable>
      <Pressable onPress={() => onDelete(card)} hitSlop={6} accessibilityLabel={`Eliminar: ${card.name}`} style={styles.iconButton}>
        <Icon name="trash" size={18} color={colors.roseSoft} />
      </Pressable>
    </View>
  </View>
)

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  main: { flex: 1, gap: 6 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  name: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600" },
  bankPill: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  bankText: { color: colors.cyan, fontSize: fontSize.xs },
  debtRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 2 },
  debtLabel: { color: colors.textMuted, fontSize: fontSize.sm },
  debt: { color: colors.text, fontSize: fontSize.lg, fontWeight: "800" },
  metaText: { color: colors.textSecondary, fontSize: fontSize.xs },
  actions: { flexDirection: "row", alignItems: "flex-start", marginRight: -6 },
  iconButton: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
})

export default CreditCardRow
