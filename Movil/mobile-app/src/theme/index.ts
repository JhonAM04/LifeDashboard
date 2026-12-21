import { Platform } from "react-native"

// Tema de la app: los mismos colores del vidrio oscuro de la web.
export const colors = {
  background: "#020617", // slate-950

  text: "#ffffff",
  textSecondary: "rgba(255,255,255,0.68)",
  textMuted: "rgba(255,255,255,0.5)",
  textFaint: "rgba(255,255,255,0.38)",

  // Vidrio
  glassFill: "rgba(255,255,255,0.10)",
  glassBorder: "rgba(255,255,255,0.25)",
  glassSoft: "rgba(255,255,255,0.06)",
  hairline: "rgba(255,255,255,0.15)",
  scrim: "rgba(2,6,23,0.72)",

  // Orbes del fondo animado
  orbViolet: "#7c3aed",
  orbCyan: "#06b6d4",
  orbFuchsia: "#c026d3",
  orbEmerald: "#34d399",

  // Marca
  violet: "#8b5cf6",
  fuchsia: "#d946ef",
  cyan: "#06b6d4",
  emerald: "#10b981",
  amber: "#fab219",
  rose: "#f43f5e",
  roseSoft: "#fecdd3",
  emeraldSoft: "#a7f3d0",
  amberSoft: "#fde68a",
  violetSoft: "#c4b5fd",
}

// Una entidad conserva su color en todos los gráficos (validada en la web contra la superficie de vidrio).
export const chartColors = {
  tasksCreated: "#8b5cf6",
  tasksDone: "#059669",
  tasksPending: "#d946ef",
  tasksOverdue: "#f43f5e",
  income: "#059669",
  expense: "#d946ef",
  savings: "#0891b2",
  statusWarning: "#fab219",
  statusCritical: "#d03b3b",
  grid: "rgba(255,255,255,0.09)",
  reference: "rgba(255,255,255,0.5)",
  surface: "#1c1636",
}

export const gradients = {
  brand: ["#8b5cf6", "#d946ef", "#06b6d4"] as const,
  sheen: ["rgba(255,255,255,0.20)", "rgba(255,255,255,0.05)", "rgba(255,255,255,0)"] as const,
}

export const radius = { card: 24, field: 14, pill: 999, chip: 999 }

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 }

export const fontSize = { xs: 11, sm: 13, md: 15, lg: 17, xl: 22, xxl: 30, hero: 40 }

// El texto dentro de un SVG no hereda la fuente en web (saldría con serifas); en el teléfono usa la del sistema.
export const chartFont = Platform.select({ web: "system-ui, -apple-system, 'Segoe UI', sans-serif", default: undefined })
