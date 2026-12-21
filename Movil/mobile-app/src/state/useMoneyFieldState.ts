import useMoneyField from "../Hooks/UseMoneyField"
import type { MoneyFieldState } from "../types/api"

// useMoneyField viene del código compartido con la web (JavaScript): este envoltorio le pone los tipos.
// initial: la moneda y el tipo de cambio que ya tenía el registro al editarlo; amount: el monto escrito (NaN mientras no sea número).
const useMoneyFieldState = (args: { initial?: { currency?: string; rate?: number | string | null }; amount: number }) =>
  useMoneyField(args) as unknown as MoneyFieldState

export default useMoneyFieldState
