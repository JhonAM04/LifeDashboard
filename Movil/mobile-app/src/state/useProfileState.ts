import useProfile from "../Hooks/UseProfile"
import type { ProfileState } from "../types/api"

// useProfile viene del código compartido con la web (JavaScript): este envoltorio le pone los tipos.
const useProfileState = () => useProfile() as unknown as ProfileState

export default useProfileState
