import useBankBreakdown from "../Hooks/UseBankBreakdown"
import type { BankBreakdownState } from "../types/api"

// useBankBreakdown viene del código compartido con la web (JavaScript): este envoltorio le pone los tipos.
const useBankBreakdownState = (version: number) => useBankBreakdown(version) as unknown as BankBreakdownState

export default useBankBreakdownState
