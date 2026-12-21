import { useEffect, useState } from "react"
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../theme"
import Text from "./AppText"

type Props = {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
}

const TRACK_W = 46
const THUMB = 20
const PAD = 3

// Interruptor con título y descripción opcional.
const Switch = ({ checked, onChange, label, description }: Props) => {
  const [position] = useState(() => new Animated.Value(checked ? 1 : 0))

  useEffect(() => {
    Animated.timing(position, { toValue: checked ? 1 : 0, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [checked, position])

  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={styles.row}
    >
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        {!!description && <Text style={styles.description}>{description}</Text>}
      </View>
      <View style={[styles.track, checked && styles.trackOn]}>
        <Animated.View
          style={[
            styles.thumb,
            { transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [PAD, TRACK_W - THUMB - PAD] }) }] },
          ]}
        />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  texts: { flex: 1 },
  label: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.sm, fontWeight: "600" },
  description: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 2 },
  track: { width: TRACK_W, height: 26, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.2)", justifyContent: "center" },
  trackOn: { backgroundColor: colors.emerald },
  thumb: { position: "absolute", left: 0, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: "#ffffff" },
})

export default Switch
