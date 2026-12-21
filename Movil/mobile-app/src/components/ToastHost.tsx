import { useEffect, useRef, useState } from "react"
import { Animated, Easing, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { TOAST_EVENT, ToastKind, ToastPayload } from "../Platform/notify"
import { on } from "../Utils/Events"
import { fontSize } from "../theme"
import GlassBlur from "./GlassBlur"
import Icon, { IconName } from "./Icon"
import Text from "./AppText"

type Toast = ToastPayload & { id: number }

const DURATION_MS = 4200

// Mismos matices que los avisos de la web: esmeralda, rosa y violeta sobre vidrio.
const KINDS: Record<ToastKind, { fill: string; border: string; text: string; icon: IconName }> = {
  success: { fill: "rgba(16,185,129,0.22)", border: "rgba(110,231,183,0.45)", text: "#d1fae5", icon: "check" },
  error: { fill: "rgba(244,63,94,0.22)", border: "rgba(253,164,175,0.45)", text: "#ffe4e6", icon: "alert" },
  info: { fill: "rgba(139,92,246,0.22)", border: "rgba(196,181,253,0.45)", text: "#ede9fe", icon: "bell" },
}

const ToastItem = ({ toast, onDone }: { toast: Toast; onDone: (id: number) => void }) => {
  const [progress] = useState(() => new Animated.Value(0))
  const style = KINDS[toast.kind]

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
    const timer = setTimeout(() => {
      Animated.timing(progress, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => onDone(toast.id))
    }, DURATION_MS)
    return () => clearTimeout(timer)
  }, [progress, onDone, toast.id])

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: style.fill, borderColor: style.border },
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) }],
        },
      ]}
    >
      <GlassBlur intensity={30} />
      <Icon name={style.icon} size={18} color={style.text} />
      <View style={styles.texts}>
        <Text style={[styles.title, { color: style.text }]}>{toast.title}</Text>
        {!!toast.description && <Text style={[styles.description, { color: style.text }]}>{toast.description}</Text>}
      </View>
    </Animated.View>
  )
}

// Dibuja los avisos que lanza notify.* desde cualquier parte (también desde los hooks compartidos con la web).
const ToastHost = () => {
  const insets = useSafeAreaInsets()
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)

  useEffect(
    () =>
      on(TOAST_EVENT, (payload: ToastPayload) => {
        setToasts((list) => [...list.slice(-2), { ...payload, id: nextId.current++ }])
      }),
    [],
  )

  const dismiss = (id: number) => setToasts((list) => list.filter((t) => t.id !== id))

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDone={dismiss} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 16, right: 16, gap: 8, zIndex: 1000, elevation: 1000 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  texts: { flex: 1 },
  title: { fontSize: fontSize.md, fontWeight: "700" },
  description: { fontSize: fontSize.sm, marginTop: 2, opacity: 0.85 },
})

export default ToastHost
