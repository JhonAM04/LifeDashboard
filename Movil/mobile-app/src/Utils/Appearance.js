// Preferencias de apariencia (fondo, tamaño, color y estilo de letra, modo rendimiento), compartidas con la app móvil. Aquí está el
// catálogo de lo que se puede elegir y cómo se dibuja cada fondo; el servidor (features/Preferences) solo guarda las claves y tiene
// la misma lista en PreferenceOptions.cs: si se agrega una opción, agregarla en los dos sitios.

// --- Fondos ---
// Cada fondo es una base oscura con "orbes" de luz (degradados radiales) que dan su paleta y, encima, una figura (scene: estrellas, olas,
// rayos de sol, luciérnagas, globos de lava, cascada, montañas; Utils/Scenes.js las genera). Las medidas de los orbes son proporciones de
// la pantalla, así sirven igual en la web y en el teléfono:
//   x, y       centro del orbe, como fracción del ancho y del alto
//   size       diámetro, como fracción del alto
//   opacity    intensidad en el centro (se desvanece hacia el borde)
//   dx, dy     cuánto se mueve (fracción del ancho y del alto); scale: tamaño máximo; duration: segundos en cada sentido
// Los fondos "static" no se mueven: su dx y dy son 0.
const orb = (color, opacity, size, x, y, dx, dy, scale, duration) => ({ color, opacity, size, x, y, dx, dy, scale, duration })
const still = (color, opacity, size, x, y) => orb(color, opacity, size, x, y, 0, 0, 1, 10)

export const BACKGROUNDS = [
    // Animados. Cada uno tiene sus luces de color (orbs) y, salvo Aurora, una figura que se mueve (scene; las dibuja Utils/Scenes.js)
    {
        id: "aurora",
        name: "Aurora",
        kind: "animated",
        base: "#020617",
        grid: true,
        scene: null,
        orbs: [
            orb("#7c3aed", 0.7, 0.7, 0.15, 0.14, 0.23, 0.1, 1.18, 10),
            orb("#06b6d4", 0.55, 0.75, 0.8, 0.875, -0.23, -0.09, 1.2, 13),
            orb("#c026d3", 0.45, 0.6, 0.665, 0.8, 0.2, -0.125, 1.15, 11.5),
            orb("#34d399", 0.32, 0.4, 0.91, 0.3, -0.15, 0.09, 1.25, 12),
        ],
    },
    {
        id: "ocean",
        name: "Océano",
        kind: "animated",
        base: "#020b1a",
        grid: false,
        scene: { type: "waves", colors: ["#0ea5e9", "#14b8a6", "#3b82f6", "#22d3ee"] },
        orbs: [orb("#0ea5e9", 0.52, 0.8, 0.15, 0.15, 0.2, 0.1, 1.15, 12), orb("#3b82f6", 0.45, 0.6, 0.75, 0.2, -0.12, 0.12, 1.1, 10)],
    },
    {
        id: "sunset",
        name: "Atardecer",
        kind: "animated",
        base: "#14081f",
        grid: false,
        scene: { type: "rays", count: 14, sun: { x: 0.8, y: 0.2, color: "#f97316", core: "#fde68a" }, rayColor: "#fbbf24", rayOpacity: 0.16, spin: 140 },
        orbs: [orb("#9333ea", 0.55, 0.8, 0.15, 0.1, 0.16, 0.12, 1.15, 13), orb("#f43f5e", 0.5, 0.75, 0.2, 0.85, 0.15, -0.1, 1.15, 12.5)],
    },
    {
        id: "forest",
        name: "Bosque",
        kind: "animated",
        base: "#02110b",
        grid: false,
        scene: { type: "fireflies", count: 16, colors: ["#bef264", "#a3e635", "#fde047", "#86efac"] },
        orbs: [
            orb("#10b981", 0.45, 0.8, 0.2, 0.2, 0.15, 0.1, 1.15, 12),
            orb("#22c55e", 0.35, 0.7, 0.85, 0.75, -0.18, -0.1, 1.2, 14),
            orb("#0d9488", 0.4, 0.65, 0.7, 0.12, -0.1, 0.14, 1.1, 10.5),
        ],
    },
    {
        id: "nebula",
        name: "Nebulosa",
        kind: "animated",
        base: "#07031a",
        grid: false,
        scene: {
            type: "stars",
            colors: ["#ffffff", "#c7d2fe", "#fde68a", "#f5d0fe"],
            layers: [
                { count: 60, radius: [0.6, 1.1], opacity: 0.8, speed: 220 },
                { count: 34, radius: [1, 1.6], opacity: 0.9, speed: 140 },
                { count: 14, radius: [1.6, 2.4], opacity: 1, speed: 90 },
            ],
        },
        orbs: [
            orb("#7c3aed", 0.55, 0.85, 0.5, 0.15, 0.2, 0.08, 1.12, 14),
            orb("#db2777", 0.4, 0.7, 0.1, 0.7, 0.14, -0.12, 1.2, 11),
            orb("#2563eb", 0.45, 0.7, 0.9, 0.6, -0.16, 0.1, 1.15, 12.5),
        ],
    },
    {
        id: "lava",
        name: "Lava",
        kind: "animated",
        base: "#12060a",
        grid: false,
        scene: { type: "lava", count: 7, colors: ["#dc2626", "#ea580c", "#d97706", "#be123c"], bottomHeavy: false },
        orbs: [orb("#dc2626", 0.45, 0.9, 0.5, 0.95, 0.1, -0.06, 1.15, 9), orb("#be123c", 0.4, 0.6, 0.2, 0.1, 0.15, 0.12, 1.2, 7.5)],
    },
    // Estáticos: imágenes que no se mueven
    {
        id: "graphite",
        name: "Grafito",
        kind: "static",
        base: "#0b0f17",
        grid: true,
        scene: null,
        orbs: [still("#475569", 0.28, 0.9, 0.5, 0.2), still("#334155", 0.28, 0.8, 0.9, 0.9)],
    },
    {
        id: "midnight",
        name: "Medianoche",
        kind: "static",
        base: "#030616",
        grid: false,
        scene: {
            type: "stars",
            colors: ["#ffffff", "#c7d2fe", "#bae6fd"],
            layers: [
                { count: 90, radius: [0.5, 1.1], opacity: 0.8, speed: 0 },
                { count: 40, radius: [1, 1.7], opacity: 0.9, speed: 0 },
                { count: 14, radius: [1.7, 2.5], opacity: 1, speed: 0 },
            ],
            moon: { x: 0.8, y: 0.2, color: "#e0e7ff", radius: 0.045, opacity: 0.95, halo: 0.25, haloOpacity: 0.2 },
        },
        orbs: [still("#1d4ed8", 0.38, 0.9, 0.1, 0.1), still("#4338ca", 0.38, 0.85, 0.9, 0.9)],
    },
    {
        id: "plum",
        name: "Ciruela",
        kind: "static",
        base: "#0f0618",
        grid: false,
        scene: {
            type: "mountains",
            colors: ["#c084fc", "#7e22ce", "#3b0764"],
            sun: { x: 0.72, y: 0.4, color: "#f0abfc", radius: 0.07, opacity: 0.85, halo: 0.3, haloOpacity: 0.3 },
        },
        orbs: [still("#7e22ce", 0.45, 0.9, 0.15, 0.15), still("#a21caf", 0.4, 0.8, 0.85, 0.85)],
    },
    {
        id: "pine",
        name: "Pino",
        kind: "static",
        base: "#021410",
        grid: false,
        scene: { type: "waterfall", band: [0.38, 0.62], colors: ["#a7f3d0", "#5eead4"], rock: "#010a08" },
        orbs: [still("#047857", 0.45, 0.9, 0.15, 0.2), still("#0f766e", 0.4, 0.85, 0.85, 0.8)],
    },
    {
        id: "ember",
        name: "Brasas",
        kind: "static",
        base: "#140708",
        grid: false,
        scene: { type: "lava", count: 7, colors: ["#b91c1c", "#c2410c", "#d97706", "#9f1239"], bottomHeavy: true },
        orbs: [still("#b91c1c", 0.4, 0.9, 0.85, 0.85), still("#c2410c", 0.35, 0.8, 0.15, 0.2)],
    },
]

// --- Tamaño de letra: multiplica todo el texto de la app ---
export const TEXT_SIZES = [
    { id: "small", label: "Pequeño", scale: 0.9 },
    { id: "normal", label: "Normal", scale: 1 },
    { id: "large", label: "Grande", scale: 1.12 },
    { id: "xlarge", label: "Muy grande", scale: 1.25 },
]

// --- Color de letra: solo colores claros y predefinidos para que siempre se lea sobre los fondos oscuros ---
export const TEXT_COLORS = [
    { id: "white", label: "Blanco", hex: "#ffffff" },
    { id: "lilac", label: "Lila", hex: "#ddd6fe" },
    { id: "sky", label: "Celeste", hex: "#bae6fd" },
    { id: "mint", label: "Menta", hex: "#a7f3d0" },
    { id: "cream", label: "Crema", hex: "#fde68a" },
    { id: "rose", label: "Rosa", hex: "#fecdd3" },
]

// --- Estilo de letra. "system" es la del equipo; las demás se cargan con la app (web: @fontsource, móvil: @expo-google-fonts) ---
export const FONTS = [
    { id: "system", label: "Predeterminada", css: null },
    { id: "inter", label: "Inter", css: '"Inter Variable", ui-sans-serif, system-ui, sans-serif' },
    { id: "nunito", label: "Nunito", css: '"Nunito Variable", ui-rounded, ui-sans-serif, system-ui, sans-serif' },
    { id: "lora", label: "Lora", css: '"Lora Variable", ui-serif, Georgia, serif' },
    { id: "mono", label: "JetBrains Mono", css: '"JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace' },
]

export const DEFAULT_APPEARANCE = {
    background: "aurora",
    textSize: "normal",
    textColor: "white",
    fontFamily: "system",
    performanceMode: false,
}

const byId = (list, id) => list.find((item) => item.id === id)

export const backgroundById = (id) => byId(BACKGROUNDS, id) ?? BACKGROUNDS[0]
export const textSizeById = (id) => byId(TEXT_SIZES, id) ?? byId(TEXT_SIZES, DEFAULT_APPEARANCE.textSize)
export const textColorById = (id) => byId(TEXT_COLORS, id) ?? byId(TEXT_COLORS, DEFAULT_APPEARANCE.textColor)
export const fontById = (id) => byId(FONTS, id) ?? byId(FONTS, DEFAULT_APPEARANCE.fontFamily)

// Cualquier cosa que llegue (el servidor, lo guardado en el equipo) se vuelve una preferencia válida: lo desconocido o ausente usa el valor
// por defecto. Así una opción que esta versión de la app todavía no conoce no la rompe.
export const normalizeAppearance = (raw) => {
    const source = raw && typeof raw === "object" ? raw : {}
    const pick = (list, value, fallback) => (list.some((item) => item.id === value) ? value : fallback)
    return {
        background: pick(BACKGROUNDS, source.background, DEFAULT_APPEARANCE.background),
        textSize: pick(TEXT_SIZES, source.textSize, DEFAULT_APPEARANCE.textSize),
        textColor: pick(TEXT_COLORS, source.textColor, DEFAULT_APPEARANCE.textColor),
        fontFamily: pick(FONTS, source.fontFamily, DEFAULT_APPEARANCE.fontFamily),
        performanceMode: source.performanceMode === true,
    }
}

export const sameAppearance = (a, b) =>
    a.background === b.background &&
    a.textSize === b.textSize &&
    a.textColor === b.textColor &&
    a.fontFamily === b.fontFamily &&
    a.performanceMode === b.performanceMode

// ¿Se mueve este fondo? Los estáticos nunca; los animados tampoco en modo rendimiento ni si el sistema pidió reducir el movimiento.
export const isMoving = (background, performanceMode, reducedMotion) => background.kind === "animated" && !performanceMode && !reducedMotion

// "#rrggbb" -> [r, g, b]
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// Cambia el blanco del texto por el color elegido, conservando su transparencia: "rgba(255,255,255,0.68)" pasa a ser el mismo
// gris suave pero del color elegido. Cualquier otro color (los de los gráficos, de estado...) se deja como está.
// Lo usa el móvil, donde los estilos traen el blanco escrito a mano; la web lo hace con una variable de CSS.
export const tintWhite = (color, hex) => {
    if (typeof color !== "string" || hex.toLowerCase() === "#ffffff") return color
    const normalized = color.trim().toLowerCase().replace(/\s+/g, "")
    if (normalized === "#fff" || normalized === "#ffffff" || normalized === "white") return hex
    const match = normalized.match(/^rgba\(255,255,255,([\d.]+)\)$/)
    if (!match) return color
    const [r, g, b] = hexToRgb(hex)
    return `rgba(${r},${g},${b},${match[1]})`
}
