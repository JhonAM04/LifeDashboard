// Paleta categórica en orden fijo: violeta, esmeralda, fucsia, cian, rosa.
// Validada con validate_palette.js sobre la superficie de vidrio oscuro (#1c1636).
// Cada entidad conserva su color en todos los gráficos.
export const COLORS = {
    tasksCreated: "#8b5cf6",
    tasksDone: "#059669",
    tasksPending: "#d946ef",
    tasksOverdue: "#f43f5e",
    income: "#059669",
    expense: "#d946ef",
    savings: "#0891b2",
}

// Estados del medidor de presupuesto (semántica reservada, siempre con icono + texto)
export const STATUS = {
    warning: "#fab219",
    critical: "#d03b3b",
}

export const INK = {
    primary: "rgba(255, 255, 255, 0.95)",
    secondary: "rgba(255, 255, 255, 0.68)",
    muted: "rgba(255, 255, 255, 0.5)",
}

export const GRID = "rgba(255, 255, 255, 0.09)"
export const REFERENCE = "rgba(255, 255, 255, 0.5)"
export const SURFACE = "#1c1636"

export const axisTick = { fill: INK.muted, fontSize: 12 }
export const lineCursor = { stroke: "rgba(255, 255, 255, 0.3)", strokeWidth: 1 }
export const barCursor = { fill: "rgba(255, 255, 255, 0.06)" }

// Mezcla un color hex con blanco: lighten("#059669", 0.4)
export const lighten = (hex, amount) => {
    const value = parseInt(hex.slice(1), 16)
    const channel = (shift) => {
        const c = (value >> shift) & 255
        return Math.round(c + (255 - c) * amount)
    }
    return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`
}
