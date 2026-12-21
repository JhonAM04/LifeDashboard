import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { splitIncome } from "../../Utils/Finance"
import { formatMoney } from "../../Utils/Format"
import { chartColors, colors, fontSize } from "../../theme"
import Text from "../AppText"

type Props = {
  // Monto del ingreso (si aún no es válido, solo se muestra el porcentaje)
  total: number
  value: number
  onChange: (value: number) => void
}

const THUMB = 28
const PRESETS = [0, 10, 20, 30, 50]

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)

// Barra deslizable con el % de un ingreso que va a ahorro; el resto va al saldo de gastos.
const SavingsSlider = ({ total, value, onChange }: Props) => {
  const [width, setWidth] = useState(0)

  // Todo el control es una sola zona táctil (sus hijos no reciben toques): la posición del dedo en ella es el valor.
  const setFromTouch = (x: number) => onChange(clamp(Math.round(((x - THUMB / 2) / Math.max(width - THUMB, 1)) * 100), 0, 100))

  const valid = Number.isFinite(total) && total > 0
  const { savings, spendable } = valid ? splitIncome(total, value) : { savings: 0, spendable: 0 }
  const travel = Math.max(width - THUMB, 0)
  const thumbX = (value / 100) * travel

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.label}>Destinar a ahorro</Text>
        <Text style={styles.percent}>{`${value} %`}</Text>
      </View>

      <View
        style={styles.hit}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Porcentaje destinado a ahorro"
        accessibilityValue={{ min: 0, max: 100, now: value, text: `${value} %` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => onChange(clamp(value + (event.nativeEvent.actionName === "increment" ? 5 : -5), 0, 100))}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => setFromTouch(event.nativeEvent.locationX)}
        onResponderMove={(event) => setFromTouch(event.nativeEvent.locationX)}
      >
        <View pointerEvents="none" style={styles.track}>
          <View style={[styles.fill, { width: thumbX + THUMB / 2 }]} />
        </View>
        <View pointerEvents="none" style={[styles.thumb, { left: thumbX }]} />
      </View>

      <View style={styles.scale}>
        <Text style={styles.scaleText}>0 %</Text>
        <Text style={styles.scaleText}>100 %</Text>
      </View>

      <View style={styles.presets}>
        {PRESETS.map((preset) => (
          <Pressable
            key={preset}
            onPress={() => onChange(preset)}
            accessibilityRole="button"
            accessibilityLabel={`${preset} %`}
            style={[styles.preset, value === preset && styles.presetActive]}
          >
            <Text style={[styles.presetText, value === preset && styles.presetTextActive]}>{`${preset} %`}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.split} accessibilityElementsHidden>
        <View style={[styles.splitSavings, { flex: value }]} />
        <View style={[styles.splitSpendable, { flex: 100 - value }]} />
      </View>

      <View style={styles.boxes}>
        <View style={styles.box}>
          <View style={styles.boxLabel}>
            <View style={[styles.dot, { backgroundColor: chartColors.savings }]} />
            <Text style={styles.boxLabelText}>Ahorro</Text>
          </View>
          <Text style={styles.boxValue}>{valid ? formatMoney(savings) : "—"}</Text>
        </View>
        <View style={styles.box}>
          <View style={styles.boxLabel}>
            <View style={[styles.dot, { backgroundColor: chartColors.income }]} />
            <Text style={styles.boxLabelText}>Para gastos</Text>
          </View>
          <Text style={styles.boxValue}>{valid ? formatMoney(spendable) : "—"}</Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  percent: { color: colors.text, fontSize: fontSize.xl, fontWeight: "800" },
  hit: { height: 44, justifyContent: "center" },
  track: { height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.16)", overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: chartColors.savings },
  thumb: {
    position: "absolute",
    top: 8,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: "#ffffff",
    borderWidth: 3,
    borderColor: chartColors.savings,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  scale: { flexDirection: "row", justifyContent: "space-between" },
  scaleText: { color: colors.textFaint, fontSize: fontSize.xs },
  presets: { flexDirection: "row", gap: 8, marginTop: 12 },
  preset: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  presetActive: { borderColor: "rgba(255,255,255,0.5)", backgroundColor: "rgba(255,255,255,0.2)" },
  presetText: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "600" },
  presetTextActive: { color: colors.text },
  split: { flexDirection: "row", height: 8, gap: 2, borderRadius: 4, overflow: "hidden", marginTop: 16 },
  splitSavings: { backgroundColor: chartColors.savings },
  splitSpendable: { backgroundColor: chartColors.income },
  boxes: { flexDirection: "row", gap: 12, marginTop: 12 },
  box: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  boxLabel: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  boxLabelText: { color: colors.textMuted, fontSize: fontSize.xs },
  boxValue: { color: colors.text, fontSize: fontSize.md, fontWeight: "700", marginTop: 2 },
})

export default SavingsSlider
