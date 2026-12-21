import { Pressable, StyleSheet, View } from "react-native"
import { useNavigation } from "@react-navigation/native"
import { formatMoney } from "../../Utils/Format"
import { chartColors, colors, fontSize } from "../../theme"
import type { Wallet } from "../../types/api"
import Text from "../AppText"
import GlassCard from "../GlassCard"
import Icon, { IconName } from "../Icon"

// Una parte del saldo: ícono con el color que tiene en Finanzas, etiqueta y monto
const Part = ({ icon, color, label, value }: { icon: IconName; color: string; label: string; value: number }) => (
  <View style={styles.part}>
    <View style={[styles.partIcon, { backgroundColor: `${color}66` }]}>
      <Icon name={icon} size={18} color={colors.text} />
    </View>
    <View style={styles.partText}>
      <Text style={styles.partLabel}>{label}</Text>
      <Text style={styles.partValue} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(value)}
      </Text>
    </View>
  </View>
)

// Saldo actual: lo que tienes hoy (disponible + ahorro). No depende del mes, así que no vuelve a 0.00 cuando empieza uno nuevo.
const CurrentBalanceCard = ({ wallet }: { wallet: Wallet }) => {
  const navigation = useNavigation<{ navigate: (screen: string) => void }>()

  return (
    <Pressable onPress={() => navigation.navigate("Finance")} accessibilityRole="button" accessibilityLabel="Saldo actual. Ver finanzas" style={({ pressed }) => pressed && styles.pressed}>
      <GlassCard padding={18} intensity={30}>
        <View style={styles.header}>
          <View style={[styles.iconBox, { backgroundColor: `${chartColors.tasksCreated}66` }]}>
            <Icon name="wallet" size={20} color={colors.text} />
          </View>
          <Text style={styles.label}>Saldo actual</Text>
          <Icon name="chevronRight" size={18} color={colors.textFaint} />
        </View>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(wallet.totalBalance)}
        </Text>
        <Text style={styles.hint}>Tu saldo disponible más tu ahorro, a hoy</Text>

        <View style={styles.parts}>
          <Part icon="wallet" color={chartColors.income} label="Disponible" value={wallet.spendableBalance} />
          <Part icon="lock" color={chartColors.savings} label="Ahorro" value={wallet.savingsBalance} />
        </View>
      </GlassCard>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  label: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
  value: { color: colors.text, fontSize: 36, fontWeight: "800", letterSpacing: -0.5, marginTop: 14 },
  hint: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 6 },
  parts: { flexDirection: "row", gap: 10, marginTop: 16 },
  part: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  partIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  partText: { flex: 1 },
  partLabel: { color: colors.textMuted, fontSize: fontSize.xs },
  partValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", marginTop: 1 },
  pressed: { opacity: 0.85 },
})

export default CurrentBalanceCard
