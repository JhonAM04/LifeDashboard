import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { colors, fontSize, radius } from "../../theme"
import type { Bank, CreditCard } from "../../types/api"
import Icon from "../Icon"
import Text from "../AppText"
import CreditCardSheet, { CreditCardValues } from "./CreditCardSheet"

type Props = {
  label?: string
  creditCards: CreditCard[]
  banks: Bank[]
  // id de la tarjeta elegida ("" = sin tarjeta)
  value: string
  onChange: (id: string) => void
  // Debe devolver la tarjeta creada y lanzar si falla (quien llama ya avisó del error)
  onCreate: (values: CreditCardValues) => Promise<CreditCard>
  onCreateBank: (name: string) => Promise<Bank>
}

// Elige la tarjeta de crédito con la que se paga un gasto o una compra a cuotas (opcional), entre fichas. "Nueva" abre el
// formulario completo (tiene más datos que un banco, así que no cabe como mini formulario aquí mismo).
const CreditCardPicker = ({ label = "Tarjeta de crédito", creditCards, banks, value, onChange, onCreate, onCreateBank }: Props) => {
  const [creating, setCreating] = useState(false)

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        <Text style={styles.hint}>{"  Opcional"}</Text>
      </Text>

      <View style={styles.chips}>
        {[{ id: "", name: "Sin tarjeta" }, ...creditCards].map((card) => {
          const selected = card.id === value
          return (
            <Pressable
              key={card.id || "none"}
              onPress={() => onChange(card.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{card.name}</Text>
            </Pressable>
          )
        })}

        <Pressable onPress={() => setCreating(true)} accessibilityRole="button" accessibilityLabel="Nueva tarjeta de crédito" style={[styles.chip, styles.chipNew]}>
          <Icon name="plus" size={14} color={colors.textSecondary} />
          <Text style={styles.chipText}>Nueva</Text>
        </Pressable>
      </View>

      <CreditCardSheet
        open={creating}
        card={null}
        banks={banks}
        onCreateBank={onCreateBank}
        onClose={() => setCreating(false)}
        onSubmit={async (values) => {
          const created = await onCreate(values)
          onChange(created.id)
        }}
      />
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
})

export default CreditCardPicker
