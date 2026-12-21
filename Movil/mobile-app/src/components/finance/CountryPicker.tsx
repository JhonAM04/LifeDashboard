import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { COUNTRIES } from "../../Utils/Countries"
import { colors, fontSize, radius } from "../../theme"
import Field from "../Field"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Text from "../AppText"

type Props = {
  label?: string
  hint?: string
  // Nombre del país elegido ("" = ninguno)
  value: string
  onChange: (name: string) => void
  disabled?: boolean
  // Agrega la opción "Sin elegir" (el país es opcional en Ajustes)
  allowEmpty?: boolean
}

// Quita tildes y mayúsculas para buscar "peru" y encontrar "Perú"
const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

// Lo de dentro de la hoja: buscador y lista (se borra el texto buscado cada vez que se abre)
const CountryList = ({ value, allowEmpty, onPick }: { value: string; allowEmpty: boolean; onPick: (name: string) => void }) => {
  const [query, setQuery] = useState("")
  const text = plain(query.trim())
  const results = text ? COUNTRIES.filter((country) => plain(country.name).includes(text)) : COUNTRIES

  return (
    <>
      <Field label="Buscar" icon="pin" placeholder="Ej. Perú, Chile, España" autoCapitalize="none" autoCorrect={false} value={query} onChangeText={setQuery} />
      <View style={styles.list}>
        {allowEmpty && !text && (
          <Pressable onPress={() => onPick("")} accessibilityRole="radio" accessibilityState={{ checked: value === "" }} style={[styles.row, value === "" && styles.rowSelected]}>
            <Text style={styles.name}>Sin elegir</Text>
            {value === "" && <Icon name="check" size={18} color={colors.emerald} />}
          </Pressable>
        )}
        {results.map((country) => {
          const selected = country.name === value
          return (
            <Pressable key={country.code} onPress={() => onPick(country.name)} accessibilityRole="radio" accessibilityState={{ checked: selected }} style={[styles.row, selected && styles.rowSelected]}>
              <Text style={styles.name} numberOfLines={1}>
                {country.name}
              </Text>
              {selected && <Icon name="check" size={18} color={colors.emerald} />}
            </Pressable>
          )
        })}
        {results.length === 0 && <Text style={styles.empty}>Ningún país coincide con lo que escribiste.</Text>}
      </View>
    </>
  )
}

// Elige el país: un campo que abre una hoja con buscador.
const CountryPicker = ({ label = "País", hint, value, onChange, disabled = false, allowEmpty = false }: Props) => {
  const [open, setOpen] = useState(false)

  const pick = (name: string) => {
    onChange(name)
    setOpen(false)
  }

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {hint ? <Text style={styles.hint}>{`  ${hint}`}</Text> : null}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || "sin elegir"}. Toca para cambiarlo`}
        style={[styles.box, disabled && styles.boxDisabled]}
      >
        <Icon name="pin" size={18} color={colors.textMuted} />
        <Text style={styles.value} numberOfLines={1}>
          {value || "Sin elegir"}
        </Text>
        <Icon name="chevronDown" size={18} color={colors.textMuted} />
      </Pressable>

      <Sheet open={open} onClose={() => setOpen(false)} title="Elige tu país" description="Busca por nombre">
        <CountryList value={value} allowEmpty={allowEmpty} onPick={pick} />
      </Sheet>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { color: "rgba(255,255,255,0.82)", fontSize: fontSize.sm, fontWeight: "600" },
  hint: { color: colors.textFaint, fontWeight: "400", fontSize: fontSize.xs },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: colors.glassFill,
    paddingHorizontal: 14,
  },
  boxDisabled: { opacity: 0.55 },
  value: { flex: 1, color: colors.text, fontSize: fontSize.md },
  list: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 12, borderRadius: radius.field },
  rowSelected: { backgroundColor: "rgba(255,255,255,0.12)" },
  name: { flex: 1, color: colors.text, fontSize: fontSize.md },
  empty: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: "center", paddingVertical: 20 },
})

export default CountryPicker
