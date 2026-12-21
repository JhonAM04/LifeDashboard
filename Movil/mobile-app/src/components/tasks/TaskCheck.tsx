import { useRef, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import Svg, { Path } from "react-native-svg"
import { useProgress } from "../../charts/useProgress"
import { colors } from "../../theme"

type Props = {
  checked: boolean
  busy: boolean
  label: string
  // Al marcarla entrega el centro de la casilla en la pantalla (para los fuegos artificiales)
  onToggle: (point: { x: number; y: number }) => void
}

// Largo del trazo de la palomita (dos tramos: 6.36 + 13.79)
const TICK_LENGTH = 21

// Casilla de completar. Una vez marcada queda bloqueada: las tareas finalizadas no se reabren.
const TaskCheck = ({ checked, busy, label, onToggle }: Props) => {
  const box = useRef<View>(null)
  // Las que ya llegan finalizadas se ven marcadas de una vez; solo se dibuja la palomita al marcarlas ahora.
  const [initiallyChecked] = useState(checked)
  const draw = useProgress(480, 0, checked)
  const progress = checked ? (initiallyChecked ? 1 : draw) : 0

  const press = () =>
    box.current?.measureInWindow((x, y, width, height) => onToggle({ x: x + width / 2, y: y + height / 2 }))

  return (
    <Pressable
      onPress={press}
      disabled={checked || busy}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, busy }}
    >
      <View ref={box} collapsable={false} style={[styles.box, checked && styles.checked, busy && styles.busy]}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path
            d="m5 12.5 4.5 4.5L19 7.5"
            stroke={colors.text}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={TICK_LENGTH}
            strokeDashoffset={TICK_LENGTH * (1 - progress)}
          />
        </Svg>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  box: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  checked: {
    borderColor: "rgba(110,231,183,0.6)",
    backgroundColor: colors.emerald,
    shadowColor: colors.emerald,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  busy: { opacity: 0.55 },
})

export default TaskCheck
