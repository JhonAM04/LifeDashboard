import useDashboard from "../Hooks/UseDashboard"
import type { DashboardState } from "../types/api"

// useDashboard viene del código compartido con la web (JavaScript): este envoltorio le pone los tipos.
const useDashboardState = () => useDashboard() as unknown as DashboardState

export default useDashboardState
