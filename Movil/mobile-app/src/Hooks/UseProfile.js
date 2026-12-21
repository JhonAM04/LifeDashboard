import { useContext } from "react"
import { ProfileContext } from "../Context/ProfileContext"

const useProfile = () => useContext(ProfileContext)

export default useProfile
