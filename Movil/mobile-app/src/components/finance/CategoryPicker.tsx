import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../../theme"
import type { Category } from "../../types/api"
import Button from "../Button"
import Field from "../Field"
import Icon from "../Icon"
import Text from "../AppText"

type Props = {
  categories: Category[]
  value: string
  onChange: (id: string) => void
  // Debe devolver la categoría creada y lanzar si falla (quien llama ya avisó del error)
  onCreate: (name: string) => Promise<Category>
}

// Elige la categoría de un gasto entre fichas. "Nueva" despliega un mini formulario aquí mismo (sin abrir otra hoja).
const CategoryPicker = ({ categories, value, onChange, onCreate }: Props) => {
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
      <Text style={styles.label}>Categoría</Text>

      <View style={styles.chips}>
        {categories.map((category) => {
          const selected = category.id === value
          return (
            <Pressable
              key={category.id}
              onPress={() => onChange(category.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{category.name}</Text>
            </Pressable>
          )
        })}

        <Pressable onPress={() => setCreating((c) => !c)} accessibilityRole="button" accessibilityLabel="Nueva categoría" style={[styles.chip, styles.chipNew]}>
          <Icon name={creating ? "x" : "plus"} size={14} color={colors.textSecondary} />
          <Text style={styles.chipText}>{creating ? "Cancelar" : "Nueva"}</Text>
        </Pressable>
      </View>

      {categories.length === 0 && !creating && <Text style={styles.empty}>Aún no tienes categorías. Crea la primera con «Nueva».</Text>}

      {creating && (
        <View style={styles.create}>
          <Field label="Nombre de la categoría" icon="tag" placeholder="Ej. Transporte, Ocio, Mascotas" maxLength={40} value={name} onChangeText={setName} />
          <Button title={busy ? "Creando..." : "Crear categoría"} compact onPress={create} disabled={busy || !name.trim()} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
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
  empty: { color: colors.textMuted, fontSize: fontSize.xs },
  create: {
    gap: 12,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: "rgba(0,0,0,0.2)",
    padding: 12,
  },
})

export default CategoryPicker
