import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../../theme"
import type { Bank } from "../../types/api"
import Button from "../Button"
import Field from "../Field"
import Icon from "../Icon"
import Text from "../AppText"

type Props = {
  label?: string
  banks: Bank[]
  // id del banco elegido ("" = sin banco)
  value: string
  onChange: (id: string) => void
  // Debe devolver el banco creado y lanzar si falla (quien llama ya avisó del error)
  onCreate: (name: string) => Promise<Bank>
}

// Elige el banco de un gasto o un ingreso (opcional) entre fichas. "Nuevo" despliega un mini formulario aquí mismo, como las categorías.
const BankPicker = ({ label = "Banco", banks, value, onChange, onCreate }: Props) => {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)

  const create = async () => {
    setBusy(true)
    try {
      const created = await onCreate(name.trim())
      onChange(created.id)
      setName("")
      setCreating(false)
    } catch {
      // Quien llama ya avisó del error; el formulario queda abierto para corregir.
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        <Text style={styles.hint}>{"  Opcional"}</Text>
      </Text>

      <View style={styles.chips}>
        {[{ id: "", name: "Sin banco" }, ...banks].map((bank) => {
          const selected = bank.id === value
          return (
            <Pressable
              key={bank.id || "none"}
              onPress={() => onChange(bank.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{bank.name}</Text>
            </Pressable>
          )
        })}

        <Pressable onPress={() => setCreating((c) => !c)} accessibilityRole="button" accessibilityLabel="Nuevo banco" style={[styles.chip, styles.chipNew]}>
          <Icon name={creating ? "x" : "plus"} size={14} color={colors.textSecondary} />
          <Text style={styles.chipText}>{creating ? "Cancelar" : "Nuevo"}</Text>
        </Pressable>
      </View>

      {creating && (
        <View style={styles.create}>
          <Field label="Nombre del banco" icon="bank" placeholder="Ej. BBVA, BCP, Efectivo, Yape" maxLength={40} value={name} onChangeText={setName} />
          <Button title={busy ? "Creando..." : "Crear banco"} compact onPress={create} disabled={busy || !name.trim()} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  hint: { color: colors.textFaint, fontWeight: "400", fontSize: fontSize.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.06)",
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipSelected: { borderColor: "rgba(255,255,255,0.6)", backgroundColor: "rgba(255,255,255,0.22)" },
  chipNew: { borderStyle: "dashed" },
  chipText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
  chipTextSelected: { color: colors.text },
  create: {
    gap: 12,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: "rgba(0,0,0,0.2)",
    padding: 12,
  },
})

export default BankPicker
