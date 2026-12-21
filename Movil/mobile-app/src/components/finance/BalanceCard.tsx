import { Pressable, StyleSheet, View } from "react-native"
import { formatMoney } from "../../Utils/Format"
import { colors, fontSize } from "../../theme"
import GlassCard from "../GlassCard"
import Icon, { IconName } from "../Icon"
import Text from "../AppText"

type Props = {
  label: string
  value?: number | null
  hint: string
  icon: IconName
  color: string
  // Con onPress toda la tarjeta es un botón (ej. para ajustar el saldo a mano)
  onPress?: () => void
  actionLabel?: string
}

// Saldo de la billetera: etiqueta, monto y una nota de cómo se comporta.
const BalanceCard = ({ label, value, hint, icon, color, onPress, actionLabel }: Props) => {
  const content = (
    <GlassCard padding={18} intensity={30}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: `${color}66` }]}>
          <Icon name={icon} size={20} color={colors.text} />
        </View>
        <Text style={styles.label}>{label}</Text>
        {onPress && (
          <View style={styles.edit}>
            <Icon name="edit" size={18} color={colors.textFaint} />
          </View>
        )}
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
        {value == null ? "—" : formatMoney(value)}
      </Text>
      <Text style={styles.hint}>{hint}</Text>
    </GlassCard>
  )

  if (!onPress) return content

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={actionLabel} style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
  edit: { marginLeft: "auto" },
  value: { color: colors.text, fontSize: 30, fontWeight: "800", letterSpacing: -0.5, marginTop: 14 },
  hint: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 6 },
  pressed: { opacity: 0.85 },
})

export default BalanceCard
