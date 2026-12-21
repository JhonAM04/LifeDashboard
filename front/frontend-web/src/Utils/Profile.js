import { dateFromApi } from "./Dates"

export const normalizeProfile = (profile) => ({ ...profile, birthDate: dateFromApi(profile.birthDate) })
