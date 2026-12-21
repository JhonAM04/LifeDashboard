import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../theme"
import Text from "./AppText"

type Option = { value: string; label: string }

type Props = {
  label: string
  hint?: string
  options: Option[]
  // "" = nada elegido
  value: string
  onChange: (value: string) => void
  // Permite volver a no elegir nada tocando de nuevo la ficha elegida
  clearable?: boolean
  error?: string
}

// Elige una opción entre fichas (el "select" de la app: en el teléfono es más cómodo que un desplegable).
const ChipSelect = ({ label, hint, options, value, onChange, clearable = false, error }: Props) => (
  <View style={styles.wrapper}>
    <Text style={styles.label}>
      {label}
      {hint ? <Text style={styles.hint}>{`  ${hint}`}</Text> : null}
    </Text>

    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(selected && clearable ? "" : option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[styles.chip, selected && styles.chipSelected, !!error && !selected && styles.chipError]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
          </Pressable>
        )
      })}
    </View>

    {!!error && <Text style={styles.error}>{error}</Text>}
  </View>
)

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  hint: { color: colors.textFaint, fontWeight: "400", fontSize: fontSize.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipSelected: { borderColor: "rgba(255,255,255,0.6)", backgroundColor: "rgba(255,255,255,0.22)" },
  chipError: { borderColor: colors.rose },
  chipText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
  chipTextSelected: { color: colors.text },
  error: { color: colors.roseSoft, fontSize: fontSize.xs },
})

export default ChipSelect
