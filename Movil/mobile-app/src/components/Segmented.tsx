import { useEffect, useState } from "react"
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../theme"
import Text from "./AppText"

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

// Selector segmentado con un indicador que se desliza hacia la opción elegida.
function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const [width, setWidth] = useState(0)
  const [position] = useState(() => new Animated.Value(0))
  const index = Math.max(0, options.findIndex((o) => o.value === value))
  const segment = width > 0 ? (width - 8) / options.length : 0

  useEffect(() => {
    Animated.timing(position, { toValue: index, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [index, position])

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)

  return (
    <View style={styles.track} onLayout={onLayout} accessibilityRole="tablist">
      {segment > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            { width: segment, transform: [{ translateX: Animated.multiply(position, segment) }] },
          ]}
        />
      )}
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.option}
          >
            <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1} adjustsFontSizeToFit>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: "rgba(0,0,0,0.22)",
  },
  indicator: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    borderRadius: radius.field - 4,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  option: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: "600" },
  labelActive: { color: colors.text },
})

export default Segmented
