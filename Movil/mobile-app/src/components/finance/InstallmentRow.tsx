import { Pressable, StyleSheet, View } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { formatDate, formatMoney } from "../../Utils/Format"
import { nextInstallmentText } from "../../Utils/Installments"
import { colors, fontSize, gradients } from "../../theme"
import type { Subscription, SubscriptionStatus } from "../../types/api"
import Button from "../Button"
import Icon, { IconName } from "../Icon"
import Text from "../AppText"

type Props = {
  plan: Subscription
  busy: boolean
  onConfirm: (plan: Subscription) => void
  onEdit: (plan: Subscription) => void
  onDelete: (plan: Subscription) => void
}

const STATUS: Record<SubscriptionStatus, { label: string; icon: IconName; color: string; border: string; fill: string }> = {
  scheduled: { label: "Programada", icon: "clock", color: "rgba(255,255,255,0.7)", border: "rgba(255,255,255,0.2)", fill: "rgba(255,255,255,0.05)" },
  due: { label: "Por confirmar", icon: "bell", color: "#fde68a", border: "rgba(252,211,77,0.3)", fill: "rgba(250,178,25,0.15)" },
  insufficient: { label: "Sin saldo", icon: "alert", color: "#fecdd3", border: "rgba(253,164,175,0.3)", fill: "rgba(244,63,94,0.15)" },
  paused: { label: "Pausada", icon: "pause", color: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.1)", fill: "rgba(255,255,255,0.05)" },
  completed: { label: "Pagada", icon: "check", color: "#a7f3d0", border: "rgba(110,231,183,0.3)", fill: "rgba(16,185,129,0.15)" },
}

// Una compra a cuotas: nombre y valor de la cuota arriba; avance y próxima cuota debajo; lo que falta pagar y las acciones al final.
const InstallmentRow = ({ plan: p, busy, onConfirm, onEdit, onDelete }: Props) => {
  const look = STATUS[p.status]
  const completed = p.status === "completed"
  const total = p.totalInstallments ?? 0
  const percent = total > 0 ? Math.round((p.installmentsDone / total) * 100) : 0
  // Pagar: siempre en las manuales (también por adelantado); en las automáticas solo si quedó pendiente por falta de saldo
  const canConfirm = !completed && (!p.autoCharge || p.status === "insufficient")
  const pending = p.pendingCount > 1 ? ` · ${p.pendingCount}` : ""

  return (
    <View style={[styles.row, completed && styles.inactive]}>
      <View style={styles.top}>
        <Text style={styles.description} numberOfLines={2}>
          {p.description}
        </Text>
        <View style={styles.amountBox}>
          <Text style={styles.amount}>{formatMoney(p.grossAmount, p.currency)}</Text>
          {p.currentRate != null && <Text style={styles.equivalent}>{p.mainAmount != null ? `≈ ${formatMoney(p.mainAmount)}` : "Sin tipo de cambio hoy"}</Text>}
          <Text style={styles.amountNote}>por cuota</Text>
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.category}>
          <Icon name="tag" size={11} color={colors.textSecondary} />
          <Text style={styles.categoryText}>{p.categoryName}</Text>
        </View>
        {!!p.bankName && (
          <View style={styles.inline}>
            <Icon name="bank" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{p.bankName}</Text>
          </View>
        )}
        {!!p.creditCardName && (
          <View style={styles.inline}>
            <Icon name="creditCard" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{p.creditCardName}</Text>
          </View>
        )}
        <View style={[styles.pill, { borderColor: look.border, backgroundColor: look.fill }]}>
          <Icon name={look.icon} size={12} color={look.color} />
          <Text style={[styles.pillText, { color: look.color }]}>{`${look.label}${pending}`}</Text>
        </View>
      </View>

      <View>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel={`${p.installmentsDone} de ${total} cuotas pagadas`}
          accessibilityValue={{ min: 0, max: total, now: p.installmentsDone }}
        >
          <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${percent}%` }]} />
        </View>
        <Text style={styles.progressText}>{`${p.installmentsDone} de ${total} pagadas`}</Text>
      </View>

      {!completed && (
        <View style={styles.meta}>
          <View style={styles.inline}>
            <Icon name="calendar" size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{`${formatDate(p.nextDueDate)} · ${nextInstallmentText(p)}`}</Text>
          </View>
          <Text style={styles.mode}>{p.autoCharge ? "Se descuenta sola" : "Tú confirmas el pago"}</Text>
        </View>
      )}

      <View style={styles.debtRow}>
        <Text style={styles.debtLabel}>Te falta pagar</Text>
        <View style={styles.debtBox}>
          <Text style={styles.debt}>{formatMoney(p.remainingDebt, p.currency)}</Text>
          {p.remainingInterest != null && p.remainingInterest > 0 && <Text style={styles.interest}>{`incl. interés ${formatMoney(p.remainingInterest, p.currency)}`}</Text>}
          {p.totalInterest === 0 && <Text style={styles.noInterest}>Sin intereses</Text>}
        </View>
      </View>

      <View style={styles.actions}>
        {canConfirm && <Button title="Pagar cuota" compact disabled={busy} onPress={() => onConfirm(p)} style={styles.confirm} />}
        <View style={styles.icons}>
          {!completed && (
            <Pressable onPress={() => onEdit(p)} hitSlop={6} accessibilityLabel={`Editar: ${p.description}`} style={styles.iconButton}>
              <Icon name="edit" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
          <Pressable onPress={() => onDelete(p)} hitSlop={6} accessibilityLabel={`Eliminar: ${p.description}`} style={styles.iconButton}>
            <Icon name="trash" size={18} color={colors.roseSoft} />
          </Pressable>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { gap: 10, paddingVertical: 14, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  inactive: { opacity: 0.6 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  description: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600", lineHeight: 20 },
  amountBox: { alignItems: "flex-end" },
  amount: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  amountNote: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 1 },
  equivalent: { color: colors.amberSoft, fontSize: fontSize.xs, marginTop: 1 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6 },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { color: colors.textSecondary, fontSize: fontSize.xs },
  mode: { color: colors.textFaint, fontSize: fontSize.xs },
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
  bankText: { color: colors.cyan, fontSize: fontSize.xs },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 2 },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  track: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
  progressText: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 6 },
  debtRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  debtLabel: { color: colors.textMuted, fontSize: fontSize.sm },
  debtBox: { alignItems: "flex-end" },
  debt: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  interest: { color: "rgba(245,208,254,0.8)", fontSize: fontSize.xs, marginTop: 1 },
  noInterest: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 1 },
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 },
  confirm: { flex: 1, maxWidth: 170 },
  icons: { flexDirection: "row", marginLeft: "auto", marginRight: -6 },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
})

export default InstallmentRow
