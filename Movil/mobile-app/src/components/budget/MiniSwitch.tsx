import { Pressable, StyleSheet, View } from "react-native"
import { colors } from "../../theme"

type Props = { checked: boolean; onChange: (value: boolean) => void; label: string }

// Interruptor pequeño (solo la pastilla) para encender o apagar algo dentro de una tarjeta; el nombre va como etiqueta de accesibilidad.
const MiniSwitch = ({ checked, onChange, label }: Props) => (
  <Pressable
    onPress={() => onChange(!checked)}
    hitSlop={8}
    accessibilityRole="switch"
    accessibilityState={{ checked }}
    accessibilityLabel={label}
    style={[styles.track, checked && styles.trackOn]}
  >
    <View style={styles.thumb} />
  </Pressable>
)

const styles = StyleSheet.create({
  track: { width: 46, height: 26, borderRadius: 13, padding: 3, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "flex-start", justifyContent: "center" },
  trackOn: { backgroundColor: colors.emerald, alignItems: "flex-end" },
  thumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#ffffff" },
})

export default MiniSwitch
