import { ReactNode, useEffect, useState } from "react"
import { Animated, Easing, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { colors, fontSize } from "../theme"
import GlassBlur from "./GlassBlur"
import Icon from "./Icon"
import Text from "./AppText"

type Props = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
}

const SHEET_FILL = "rgba(24,16,56,0.92)"

// Hoja que sube desde abajo (el equivalente móvil de los modales de la web). El contenido se monta al abrir y se
// desmonta al terminar de cerrar, así los formularios siempre arrancan con los datos que toca.
const Sheet = ({ open, onClose, title, description, children }: Props) => {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [mounted, setMounted] = useState(open)
  const [progress] = useState(() => new Animated.Value(0))

  if (open && !mounted) setMounted(true)

  useEffect(() => {
    if (open) {
      Animated.timing(progress, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
      return
    }
    Animated.timing(progress, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
      ({ finished }) => finished && setMounted(false),
    )
  }, [open, progress])

  // No renderizar el Modal mientras está cerrado: en web, react-native-web crea el nodo del portal la primera
  // vez que el Modal se monta y no lo reordena después, así que una hoja que ya se montó una vez (aunque esté
  // cerrada) quedaría anclada por debajo de hojas abiertas más tarde. Desmontarlo del todo obliga a crear un
  // portal nuevo (al final del DOM) cada vez que se abre, así la hoja abierta más recientemente queda encima.
  if (!mounted) return null

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        </Animated.View>

        <KeyboardAvoidingView behavior="padding" style={styles.avoider} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.sheet,
              { maxHeight: height - insets.top - 24, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] },
            ]}
          >
            <GlassBlur intensity={50} />
            <View style={styles.handle} />

            <View style={styles.header}>
              <View style={styles.titles}>
                <Text style={styles.title}>{title}</Text>
                {!!description && <Text style={styles.description}>{description}</Text>}
              </View>
              <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Cerrar" style={styles.close}>
                <Icon name="x" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[styles.body, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}
            >
              {mounted ? children : null}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrim: { backgroundColor: colors.scrim },
  avoider: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    overflow: "hidden",
    backgroundColor: SHEET_FILL,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.glassBorder,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginTop: 10, backgroundColor: "rgba(255,255,255,0.28)" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  titles: { flex: 1 },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: "800", letterSpacing: -0.3 },
  description: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2 },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.glassSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  body: { paddingHorizontal: 20, paddingTop: 14, gap: 16 },
})

export default Sheet
