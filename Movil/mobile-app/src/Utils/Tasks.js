import { dateFromApi } from "./Dates"

// Prioridad: el backend usa un enum numérico (TaskPriority).
export const PRIORITIES = [
    { value: 0, label: "Baja", color: "#94a3b8" },
    { value: 1, label: "Media", color: "#fab219" },
    { value: 2, label: "Alta", color: "#f43f5e" },
]

export const DEFAULT_PRIORITY = 1

export const getPriority = (value) => PRIORITIES.find((p) => p.value === value) ?? PRIORITIES[DEFAULT_PRIORITY]

export const normalizeTask = (task) => ({ ...task, dueDate: dateFromApi(task.dueDate) })
