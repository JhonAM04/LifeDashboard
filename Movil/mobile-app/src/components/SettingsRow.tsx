import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize } from "../theme"
import GlassCard from "./GlassCard"
import Icon, { IconName } from "./Icon"
import Text from "./AppText"

type Props = { icon: IconName; title: string; text: string; onPress: () => void }

// Botón de ajustes: una tarjeta de vidrio con ícono, título y una línea de explicación. Lleva a su propia pantalla.
const SettingsRow = ({ icon, title, text, onPress }: Props) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => pressed && styles.pressed}>
    <GlassCard padding={18}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Icon name={icon} size={20} color={colors.violetSoft} />
        </View>
        <View style={styles.texts}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
        <Icon name="chevronRight" size={20} color={colors.textFaint} />
      </View>
    </GlassCard>
  </Pressable>
)

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  texts: { flex: 1 },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  text: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2, lineHeight: 19 },
})

export default SettingsRow
