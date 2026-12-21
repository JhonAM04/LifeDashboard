import { ComponentProps } from "react"
import Field from "./Field"

type Props = Omit<ComponentProps<typeof Field>, "onChangeText" | "value" | "keyboardType"> & {
  value: string
  onChangeText: (value: string) => void
  // Decimales que admite el monto: 2 (lo normal) o 0 en las monedas que no usan centavos (yen, peso chileno...)
  decimals?: number
}

// Deja solo dígitos y un punto decimal con hasta `decimals` decimales (acepta la coma de los teclados en español).
export const cleanAmount = (text: string, decimals = 2) => {
  const cleaned = text.replace(",", ".").replace(/[^0-9.]/g, "")
  if (decimals === 0) return cleaned.replace(/\./g, "")
  const dot = cleaned.indexOf(".")
  if (dot === -1) return cleaned
  return `${cleaned.slice(0, dot + 1)}${cleaned.slice(dot + 1).replace(/\./g, "").slice(0, decimals)}`
}

// Campo de monto: teclado decimal y entrada limpia.
const MoneyField = ({ value, onChangeText, decimals = 2, ...field }: Props) => (
  <Field
    {...field}
    value={value}
    onChangeText={(text) => onChangeText(cleanAmount(text, decimals))}
    keyboardType={decimals === 0 ? "number-pad" : "decimal-pad"}
    placeholder={field.placeholder ?? (decimals === 0 ? "0" : "0.00")}
  />
)

export default MoneyField
