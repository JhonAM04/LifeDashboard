import { ReactNode } from "react"
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native"
import { LinearGradient } from "expo-linear-gradient"
import { colors, gradients, radius } from "../theme"
import GlassBlur from "./GlassBlur"

type Props = {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  padding?: number
  borderRadius?: number
  intensity?: number
}

// Superficie de vidrio: desenfoque del fondo, un tinte blanco translúcido, reflejo en diagonal y borde luminoso.
const GlassCard = ({ children, style, padding = 20, borderRadius = radius.card, intensity = 35 }: Props) => (
  <View style={[styles.card, { borderRadius }, style]}>
    <GlassBlur intensity={intensity} />
    <LinearGradient
      colors={gradients.sheen}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
    <View style={{ padding }}>{children}</View>
  </View>
)

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    backgroundColor: colors.glassSoft,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
})

export default GlassCard
