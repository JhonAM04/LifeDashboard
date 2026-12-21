import { emit, on } from "./Events"

// Los avisos que salen al abrir la app van de uno en uno: primero los ingresos que llegaron a su fecha y, cuando ese
// aviso termina (o no había nada que preguntar), los cobros de suscripciones por confirmar. Así nunca se apilan dos modales.
const INCOMES_DONE_EVENT = "prompts:incomes-done"
let incomesDone = false

// Lo llama el aviso de ingresos al montarse, para empezar de cero en cada sesión
export const resetIncomesPrompt = () => {
    incomesDone = false
}

export const markIncomesPromptDone = () => {
    if (incomesDone) return
    incomesDone = true
    emit(INCOMES_DONE_EVENT)
}

// Ejecuta callback cuando el aviso de ingresos ya terminó (enseguida, si ya había terminado). Devuelve cómo cancelar la espera.
export const whenIncomesPromptDone = (callback) => {
    if (incomesDone) {
        Promise.resolve().then(callback)
        return () => {}
    }
    return on(INCOMES_DONE_EVENT, callback)
}
