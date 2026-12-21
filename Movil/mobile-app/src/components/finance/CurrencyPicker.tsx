import { useMemo, useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import useMainCurrency from "../../Hooks/UseCurrency"
import { currencyLabel, currencyOptions, searchCurrencies } from "../../Utils/Currencies"
import { colors, fontSize, radius } from "../../theme"
import Field from "../Field"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Text from "../AppText"

type Currency = { code: string; name: string; symbol: string; decimals: number }

type Props = {
  label?: string
  hint?: string
  // Código de la moneda elegida
  value: string
  onChange: (code: string) => void
  disabled?: boolean
}

// Una moneda de la lista: código, nombre y una marca si es la elegida
const Row = ({ currency, selected, onPress }: { currency: Currency; selected: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={currencyLabel(currency.code)} style={[styles.row, selected && styles.rowSelected]}>
    <Text style={styles.code}>{currency.code}</Text>
    <Text style={styles.name} numberOfLines={1}>
      {currency.name}
    </Text>
    {selected && <Icon name="check" size={18} color={colors.emerald} />}
  </Pressable>
)

const Group = ({ title, items, value, onPick }: { title: string; items: Currency[]; value: string; onPick: (code: string) => void }) => (
  <View style={styles.group}>
    <Text style={styles.groupTitle}>{title}</Text>
    {items.map((currency) => (
      <Row key={currency.code} currency={currency} selected={currency.code === value} onPress={() => onPick(currency.code)} />
    ))}
  </View>
)

// Lo de dentro de la hoja: buscador y lista. Vive dentro de la hoja para que el texto buscado se borre cada vez que se abre.
const CurrencyList = ({ value, onPick }: { value: string; onPick: (code: string) => void }) => {
  const main = useMainCurrency()
  const [query, setQuery] = useState("")
  const { frequent, others } = useMemo(() => currencyOptions(main), [main])
  const results = query.trim() ? searchCurrencies(query) : null

  return (
    <>
      <Field label="Buscar" icon="globe" placeholder="Ej. dólar, euro, USD" autoCapitalize="none" autoCorrect={false} value={query} onChangeText={setQuery} />
      {results ? (
        results.length > 0 ? (
          <Group title={`${results.length} ${results.length === 1 ? "resultado" : "resultados"}`} items={results} value={value} onPick={onPick} />
        ) : (
          <Text style={styles.empty}>Ninguna moneda coincide con lo que escribiste.</Text>
        )
      ) : (
        <>
          <Group title="Más usadas" items={frequent} value={value} onPick={onPick} />
          <Group title="Todas las monedas" items={others} value={value} onPick={onPick} />
        </>
      )}
    </>
  )
}

// Elige una moneda entre todas las del mundo: un campo que abre una hoja con buscador. Las más usadas van primero.
const CurrencyPicker = ({ label = "Moneda", hint, value, onChange, disabled = false }: Props) => {
  const [open, setOpen] = useState(false)

  const pick = (code: string) => {
    onChange(code)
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
        accessibilityLabel={`${label}: ${currencyLabel(value)}. Toca para cambiarla`}
        style={[styles.box, disabled && styles.boxDisabled]}
      >
        <Icon name="globe" size={18} color={colors.textMuted} />
        <Text style={styles.value} numberOfLines={1}>
          {currencyLabel(value)}
        </Text>
        <Icon name="chevronDown" size={18} color={colors.textMuted} />
      </Pressable>

      <Sheet open={open} onClose={() => setOpen(false)} title="Elige una moneda" description="Busca por nombre o por código">
        <CurrencyList value={value} onPick={pick} />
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
  group: { gap: 4 },
  groupTitle: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 12, borderRadius: radius.field },
  rowSelected: { backgroundColor: "rgba(255,255,255,0.12)" },
  code: { width: 44, color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  name: { flex: 1, color: colors.textSecondary, fontSize: fontSize.md },
  empty: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: "center", paddingVertical: 20 },
})

export default CurrencyPicker
