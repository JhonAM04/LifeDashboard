import useBudget from "../Hooks/UseBudget"
import type { BudgetState } from "../types/api"

// useBudget viene del código compartido con la web (JavaScript): este envoltorio le pone los tipos.
const useBudgetState = () => useBudget() as unknown as BudgetState

export default useBudgetState
