import { Pressable, StyleSheet, View } from "react-native"
import { chargeDayText } from "../../Utils/Finance"
import { formatDate, formatMoney } from "../../Utils/Format"
import { colors, fontSize } from "../../theme"
import type { Subscription, SubscriptionStatus } from "../../types/api"
import Button from "../Button"
import Icon, { IconName } from "../Icon"
import Text from "../AppText"

type Props = {
  subscription: Subscription
  busy: boolean
  onConfirm: (subscription: Subscription) => void
  onSkip: (subscription: Subscription) => void
  onToggleActive: (subscription: Subscription) => void
  onEdit: (subscription: Subscription) => void
  onDelete: (subscription: Subscription) => void
}

const STATUS: Record<SubscriptionStatus, { label: string; icon: IconName; color: string; border: string; fill: string }> = {
  scheduled: { label: "Programada", icon: "clock", color: "rgba(255,255,255,0.7)", border: "rgba(255,255,255,0.2)", fill: "rgba(255,255,255,0.05)" },
  due: { label: "Por confirmar", icon: "bell", color: "#fde68a", border: "rgba(252,211,77,0.3)", fill: "rgba(250,178,25,0.15)" },
  insufficient: { label: "Sin saldo", icon: "alert", color: "#fecdd3", border: "rgba(253,164,175,0.3)", fill: "rgba(244,63,94,0.15)" },
  paused: { label: "Pausada", icon: "pause", color: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.1)", fill: "rgba(255,255,255,0.05)" },
  completed: { label: "Pagada", icon: "check", color: "#a7f3d0", border: "rgba(110,231,183,0.3)", fill: "rgba(16,185,129,0.15)" },
}

// Una suscripción: nombre y monto arriba; cada cuánto se cobra y su estado debajo; las acciones al final.
const SubscriptionRow = ({ subscription: s, busy, onConfirm, onSkip, onToggleActive, onEdit, onDelete }: Props) => {
  const look = STATUS[s.status]
  // Confirmar: siempre en las manuales (también por adelantado); en las automáticas solo si quedó pendiente por falta de saldo
  const canConfirm = s.isActive && (!s.autoCharge || s.status === "insufficient")
  const pending = s.pendingCount > 1 ? ` · ${s.pendingCount}` : ""

  return (
    <View style={[styles.row, !s.isActive && styles.inactive]}>
      <View style={styles.top}>
        <Text style={styles.description} numberOfLines={2}>
          {s.description}
        </Text>
        <View style={styles.amountBox}>
          <Text style={styles.amount}>{formatMoney(s.grossAmount, s.currency)}</Text>
          {s.currentRate != null && <Text style={styles.equivalent}>{s.mainAmount != null ? `≈ ${formatMoney(s.mainAmount)}` : "Sin tipo de cambio hoy"}</Text>}
          {s.calculateIgv && <Text style={styles.igv}>{`IGV ${formatMoney(s.igvAmount, s.currency)}`}</Text>}
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.category}>
          <Icon name="tag" size={11} color={colors.textSecondary} />
          <Text style={styles.categoryText}>{s.categoryName}</Text>
        </View>
        {!!s.bankName && (
          <View style={styles.inline}>
            <Icon name="bank" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{s.bankName}</Text>
          </View>
        )}
        {!!s.creditCardName && (
          <View style={styles.inline}>
            <Icon name="creditCard" size={12} color={colors.cyan} />
            <Text style={styles.bankText}>{s.creditCardName}</Text>
          </View>
        )}
        <View style={styles.inline}>
          <Icon name="repeat" size={13} color={colors.textMuted} />
          <Text style={styles.metaText}>{chargeDayText(s.dayOfMonth)}</Text>
        </View>
      </View>

      <View style={styles.meta}>
        <View style={styles.inline}>
          <Icon name="calendar" size={14} color={colors.textMuted} />
          <Text style={styles.metaText}>{formatDate(s.nextDueDate)}</Text>
        </View>
        <View style={[styles.pill, { borderColor: look.border, backgroundColor: look.fill }]}>
          <Icon name={look.icon} size={12} color={look.color} />
          <Text style={[styles.pillText, { color: look.color }]}>{`${look.label}${pending}`}</Text>
        </View>
        <Text style={styles.mode}>{s.autoCharge ? "Se descuenta sola" : "Tú confirmas el pago"}</Text>
      </View>

      <View style={styles.actions}>
        {canConfirm && <Button title="Confirmar pago" compact disabled={busy} onPress={() => onConfirm(s)} style={styles.confirm} />}
        <View style={styles.icons}>
          {s.isActive && (
            <Pressable onPress={() => onSkip(s)} disabled={busy} hitSlop={6} accessibilityLabel={`Omitir el cobro de: ${s.description}`} style={styles.iconButton}>
              <Icon name="skip" size={18} color={colors.textSecondary} />
            </Pressable>
          )}
          <Pressable
            onPress={() => onToggleActive(s)}
            disabled={busy}
            hitSlop={6}
            accessibilityLabel={`${s.isActive ? "Pausar" : "Reanudar"}: ${s.description}`}
            style={styles.iconButton}
          >
            <Icon name={s.isActive ? "pause" : "play"} size={18} color={colors.textSecondary} />
          </Pressable>
          <Pressable onPress={() => onEdit(s)} hitSlop={6} accessibilityLabel={`Editar: ${s.description}`} style={styles.iconButton}>
            <Icon name="edit" size={18} color={colors.textSecondary} />
          </Pressable>
          <Pressable onPress={() => onDelete(s)} hitSlop={6} accessibilityLabel={`Eliminar: ${s.description}`} style={styles.iconButton}>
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
  igv: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 1 },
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
  actions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 },
  confirm: { flex: 1, maxWidth: 170 },
  icons: { flexDirection: "row", marginLeft: "auto", marginRight: -6 },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
})

export default SubscriptionRow
