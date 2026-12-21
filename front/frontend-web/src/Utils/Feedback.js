// Formulario de reportes de problemas y mejoras. Las claves (value) son las que reconoce el servidor.
export const FEEDBACK_SUBJECTS = [
  { value: "finance-problem", label: "Problemas en el módulo de finanzas" },
  { value: "tasks-problem", label: "Problemas en el módulo de tareas" },
  { value: "calendar-problem", label: "Problemas en el calendario" },
  { value: "account-problem", label: "Problemas con mi cuenta o perfil" },
  { value: "request", label: "Solicitudes" },
  { value: "improvement", label: "Mejoras para la app" },
  { value: "support", label: "Asistencia técnica" },
  { value: "other", label: "Otro" },
]

export const FEEDBACK_GENDERS = [
  { value: "female", label: "Femenino" },
  { value: "male", label: "Masculino" },
  { value: "other", label: "Otro" },
  { value: "prefer-not", label: "Prefiero no decirlo" },
]

export const FEEDBACK_LIMITS = { nameMax: 80, messageMin: 10, messageMax: 2000, ageMin: 5, ageMax: 120 }

// Devuelve un objeto con el error de cada campo inválido ({} si todo está bien). age es el texto escrito ("" si no hay).
export const validateFeedback = ({ name, age, subject, message }) => {
  const errors = {}
  if (!name.trim()) errors.name = "Escribe tu nombre."

  if (age.trim() !== "") {
    const value = Number(age)
    if (!Number.isInteger(value) || value < FEEDBACK_LIMITS.ageMin || value > FEEDBACK_LIMITS.ageMax) {
      errors.age = `La edad debe estar entre ${FEEDBACK_LIMITS.ageMin} y ${FEEDBACK_LIMITS.ageMax}.`
    }
  }

  if (!subject) errors.subject = "Elige un asunto."

  const length = message.trim().length
  if (length < FEEDBACK_LIMITS.messageMin) errors.message = `Cuéntanos un poco más (mínimo ${FEEDBACK_LIMITS.messageMin} caracteres).`
  else if (length > FEEDBACK_LIMITS.messageMax) errors.message = `Máximo ${FEEDBACK_LIMITS.messageMax} caracteres.`

  return errors
}
