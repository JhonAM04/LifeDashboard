import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize } from "../theme"
import Icon from "./Icon"
import Text from "./AppText"

type Props = {
  title: string
  // Texto del botón de volver (a dónde lleva)
  backLabel: string
  onBack: () => void
}

// Encabezado de las pantallas internas: botón para volver y el título.
const ScreenHeader = ({ title, backLabel, onBack }: Props) => (
  <View>
    <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Volver a ${backLabel}`} style={styles.back}>
      <Icon name="chevronLeft" size={16} color={colors.textMuted} />
      <Text style={styles.backText}>{backLabel}</Text>
    </Pressable>
    <Text style={styles.title}>{title}</Text>
  </View>
)

const styles = StyleSheet.create({
  back: { flexDirection: "row", alignItems: "center", gap: 2, alignSelf: "flex-start" },
  backText: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 6 },
})

export default ScreenHeader
