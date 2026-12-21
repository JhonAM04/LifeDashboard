import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { colors, fontSize, gradients, radius } from "../theme"
import Icon, { IconName } from "./Icon"
import Text from "./AppText"

type Props = {
  title: string
  onPress?: () => void
  variant?: "primary" | "ghost" | "danger"
  icon?: IconName
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  compact?: boolean
}

// primary: degradado de la marca · ghost: contorno translúcido · danger: acciones destructivas
const Button = ({ title, onPress, variant = "primary", icon, disabled = false, style, compact = false }: Props) => {
  const height = compact ? 40 : 50
  const content = (
    <View style={styles.content}>
      {icon && <Icon name={icon} size={compact ? 16 : 18} color={colors.text} />}
      <Text style={[styles.label, compact && styles.labelCompact, variant === "ghost" && styles.labelGhost]}>{title}</Text>
    </View>
  )

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        { height },
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {variant === "primary" ? (
        <LinearGradient
          colors={gradients.brand}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.field, overflow: "hidden", alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  center: { alignItems: "center", justifyContent: "center" },
  ghost: { backgroundColor: colors.glassSoft, borderWidth: 1, borderColor: colors.hairline },
  danger: { backgroundColor: colors.rose },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  content: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  labelCompact: { fontSize: fontSize.sm },
  labelGhost: { fontWeight: "600", color: "rgba(255,255,255,0.88)" },
})

export default Button
