// Figuras de los fondos (estrellas, olas, rayos de sol, luciérnagas, globos de lava, cascada, montañas), compartido con la app móvil.
// A partir de un fondo del catálogo (Utils/Appearance.js) y del tamaño de la pantalla devuelve una lista de capas con coordenadas en
// píxeles; la web y el móvil solo las dibujan (con SVG) y las mueven. Todo se genera con un generador de números pseudoaleatorio
// con semilla fija por fondo: las estrellas, las luciérnagas... quedan en el mismo sitio en cualquier pantalla y en cada apertura.
//
// Tipos de capa:
//   glow    luz redonda difuminada (cx, cy, r, color, opacity; hard: borde más marcado, como un globo de lava)
//   disc    círculo liso (sol, luna)
//   dots    muchos puntos pequeños (estrellas): dots [{ x, y, r, o }]
//   bars    rayitas verticales que se desvanecen por los extremos (agua que cae): bars [{ x, y, w, h, o }]
//   wave    ola: path cerrado hacia abajo, de dos pantallas de ancho y periódico para que al moverlo no se note el salto
//   ridge   silueta de montañas: path cerrado hacia abajo
//   rays    rayos de sol que salen de (cx, cy)
//   shade   polígono liso (roca)
// Movimiento (solo si la capa lo trae y el fondo se está moviendo):
//   motion { dx, dy, scale, duration, phase }   va y vuelve (glow); duration son segundos en cada sentido
//   drift  { dx, dy, duration }                 recorrido continuo en una dirección; "copy" es dónde va la segunda copia que tapa el hueco
//   spin   segundos por vuelta completa (rayos)
//   twinkle segundos de cada parpadeo (estrellas)

const mulberry32 = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const hashString = (text) => {
    let hash = 2166136261
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
    return hash >>> 0
}

const round = (value) => Math.round(value * 10) / 10

// Utilidades de azar: entre dos números, y uno de una lista
const between = (rand, min, max) => min + rand() * (max - min)
const pickOne = (rand, list) => list[Math.floor(rand() * list.length)]
const sign = (rand) => (rand() < 0.5 ? -1 : 1)

// Las luces de color del catálogo (orbs): dan la paleta de cada fondo, y debajo de ellas van las figuras
const orbLayers = (background, width, height) =>
    background.orbs.map((orb) => ({
        kind: "glow",
        cx: orb.x * width,
        cy: orb.y * height,
        r: (orb.size * height) / 2,
        color: orb.color,
        opacity: orb.opacity,
        motion:
            orb.dx || orb.dy ? { dx: orb.dx * width, dy: orb.dy * height, scale: orb.scale, duration: orb.duration, phase: 0 } : null,
    }))

// --- Estrellas: capas de puntos que suben despacio a distinta velocidad (las lejanas, más lentas) y parpadean ---
const starLayers = (scene, width, height, rand) =>
    scene.layers.map((layer, index) => {
        const dots = Array.from({ length: layer.count }, () => ({
            x: round(rand() * width),
            y: round(rand() * height),
            r: round(between(rand, layer.radius[0], layer.radius[1])),
            o: round(between(rand, 0.45, 1)),
        }))
        return {
            kind: "dots",
            dots,
            color: pickOne(rand, scene.colors),
            opacity: layer.opacity,
            drift: layer.speed ? { dx: 0, dy: -height, duration: layer.speed } : null,
            copy: { x: 0, y: height },
            twinkle: index === 0 ? 4 : index === 1 ? 6 : 0,
        }
    })

// Luna o sol: un círculo con su halo
const bodyLayers = (body, width, height) => [
    { kind: "glow", cx: body.x * width, cy: body.y * height, r: body.halo * height, color: body.color, opacity: body.haloOpacity, motion: null },
    { kind: "disc", cx: body.x * width, cy: body.y * height, r: body.radius * height, color: body.color, opacity: body.opacity },
]

// --- Olas: capas de olas que avanzan a distinta velocidad. Cada una tiene un número entero de ciclos por pantalla, así que al
// correr una pantalla de ancho queda igual que al empezar y el movimiento no tiene saltos. ---
const waveLayers = (scene, width, height, rand) =>
    scene.colors.map((color, i) => {
        const cycles = 1 + (i % 2)
        const phase = rand() * Math.PI * 2
        const baseY = height * (0.56 + i * 0.1)
        const amplitude = height * (0.02 + i * 0.006)
        const steps = 36
        const points = []
        for (let s = 0; s <= steps * 2; s++) {
            const x = (s / steps) * width
            points.push(`${round(x)},${round(baseY + amplitude * Math.sin((x / width) * Math.PI * 2 * cycles + phase))}`)
        }
        const direction = i % 2 === 0 ? -1 : 1
        return {
            kind: "wave",
            d: `M0,${round(height)} L${points.join(" L")} L${round(width * 2)},${round(height)} Z`,
            color,
            opacity: round(0.12 + i * 0.035),
            drift: { dx: direction * width, dy: 0, duration: 36 - i * 6 },
            // La ola ya mide dos pantallas: al correr una pantalla de ancho el borde derecho sigue cubierto
            shiftStart: direction === 1 ? -width : 0,
        }
    })

// --- Rayos de sol: abanico completo alrededor del sol que da una vuelta muy lenta ---
const rayLayers = (scene, width, height) => {
    const cx = scene.sun.x * width
    const cy = scene.sun.y * height
    const count = scene.count
    const rays = Array.from({ length: count }, (_, i) => {
        const center = (i / count) * Math.PI * 2
        const half = (Math.PI / count) * 0.42
        return { a0: center - half, a1: center + half }
    })
    return [
        { kind: "glow", cx, cy, r: height * 0.55, color: scene.sun.color, opacity: 0.5, motion: null },
        { kind: "rays", cx, cy, length: Math.hypot(width, height) * 1.1, rays, color: scene.rayColor, opacity: scene.rayOpacity, spin: scene.spin },
        { kind: "disc", cx, cy, r: height * 0.045, color: scene.sun.core, opacity: 0.95 },
    ]
}

// --- Luciérnagas: lucecitas que flotan, se agrandan y se achican ---
const fireflyLayers = (scene, width, height, rand) =>
    Array.from({ length: scene.count }, () => ({
        kind: "glow",
        cx: between(rand, 0.05, 0.95) * width,
        cy: between(rand, 0.1, 0.95) * height,
        r: between(rand, 0.008, 0.02) * height,
        color: pickOne(rand, scene.colors),
        opacity: round(between(rand, 0.7, 1)),
        motion: {
            dx: sign(rand) * between(rand, 0.03, 0.09) * width,
            dy: sign(rand) * between(rand, 0.04, 0.12) * height,
            scale: round(between(rand, 1.6, 2.4)),
            duration: round(between(rand, 3, 8)),
            phase: round(rand() * 100) / 100,
        },
    }))

// --- Globos de lava: globos con borde marcado que suben y bajan. En los estáticos se quedan donde cayeron (más abajo que arriba). ---
const lavaLayers = (scene, width, height, rand) =>
    Array.from({ length: scene.count }, (_, i) => {
        const radius = between(rand, 0.07, 0.17) * height
        const low = scene.bottomHeavy
        return {
            kind: "glow",
            hard: true,
            cx: between(rand, 0.08, 0.92) * width,
            cy: (low ? between(rand, 0.5, 1.02) : between(rand, 0.15, 0.95)) * height,
            r: round(radius),
            color: scene.colors[i % scene.colors.length],
            opacity: round(between(rand, 0.45, 0.65)),
            motion: {
                dx: sign(rand) * between(rand, 0.02, 0.06) * width,
                dy: -sign(rand) * between(rand, 0.18, 0.4) * height,
                scale: round(between(rand, 1.1, 1.25)),
                duration: round(between(rand, 9, 16)),
                phase: round(rand() * 100) / 100,
            },
        }
    })

// --- Cascada: chorros de agua en una franja central que caen a distinta velocidad, rocas a los lados y bruma abajo ---
const waterfallLayers = (scene, width, height, rand) => {
    const [bandStart, bandEnd] = scene.band
    const makeBars = (count, wide, minHeight, maxHeight, opacity) =>
        Array.from({ length: count }, () => {
            const inBand = rand() < 0.85
            return {
                x: round((inBand ? between(rand, bandStart, bandEnd) : between(rand, 0, 1)) * width),
                y: round(rand() * height),
                w: round(between(rand, wide[0], wide[1])),
                h: round(between(rand, minHeight, maxHeight) * height),
                o: round(between(rand, 0.5, 1) * opacity),
            }
        })
    // Dos mitades de roca irregulares, una a cada lado
    const rock = (side) => {
        const edge = []
        for (let s = 0; s <= 12; s++) {
            const y = (s / 12) * height
            const x = side === "left" ? between(rand, 0.1, 0.24) * width : width - between(rand, 0.1, 0.24) * width
            edge.push(`${round(x)},${round(y)}`)
        }
        const edgeX = side === "left" ? 0 : width
        return `M${edgeX},0 L${edge.join(" L")} L${edgeX},${round(height)} Z`
    }
    const down = (duration) => ({ dx: 0, dy: height, duration })
    return [
        { kind: "bars", bars: makeBars(36, [1.5, 3.5], 0.18, 0.45, 0.28), color: scene.colors[0], drift: down(9), copy: { x: 0, y: -height } },
        { kind: "bars", bars: makeBars(30, [1, 2.5], 0.1, 0.3, 0.2), color: scene.colors[1], drift: down(6), copy: { x: 0, y: -height } },
        { kind: "glow", cx: width / 2, cy: height * 1.02, r: height * 0.4, color: scene.colors[1], opacity: 0.35, motion: null },
        { kind: "shade", d: rock("left"), color: scene.rock, opacity: 0.85 },
        { kind: "shade", d: rock("right"), color: scene.rock, opacity: 0.85 },
    ]
}

// --- Montañas: tres siluetas, de la lejana (clara) a la cercana (oscura), con el sol o la luna detrás ---
const ridgeLayers = (scene, width, height, rand) => {
    const ridge = (baseY, roughness, color, opacity) => {
        // Desplazamiento del punto medio: cada pasada parte los tramos en dos y los mueve un poco, más suave cada vez
        let heights = [baseY + between(rand, -0.04, 0.04) * height, baseY + between(rand, -0.04, 0.04) * height]
        let spread = roughness * height
        for (let pass = 0; pass < 6; pass++) {
            const next = []
            for (let i = 0; i < heights.length - 1; i++) {
                next.push(heights[i], (heights[i] + heights[i + 1]) / 2 + between(rand, -spread, spread))
            }
            next.push(heights[heights.length - 1])
            heights = next
            spread *= 0.52
        }
        const points = heights.map((y, i) => `${round((i / (heights.length - 1)) * width)},${round(y)}`)
        return { kind: "ridge", d: `M0,${round(height)} L${points.join(" L")} L${round(width)},${round(height)} Z`, color, opacity }
    }
    return [
        ...bodyLayers(scene.sun, width, height),
        ridge(height * 0.62, 0.16, scene.colors[0], 0.35),
        ridge(height * 0.74, 0.12, scene.colors[1], 0.6),
        ridge(height * 0.88, 0.08, scene.colors[2], 0.9),
    ]
}

const GENERATORS = {
    stars: (scene, w, h, rand) => [...starLayers(scene, w, h, rand), ...(scene.moon ? bodyLayers(scene.moon, w, h) : [])],
    waves: waveLayers,
    rays: (scene, w, h) => rayLayers(scene, w, h),
    fireflies: fireflyLayers,
    lava: lavaLayers,
    waterfall: waterfallLayers,
    mountains: ridgeLayers,
}

// Quita todo movimiento de una capa: así un fondo estático no puede animarse por error en ninguna pantalla
const MOTION_KEYS = ["motion", "drift", "copy", "spin", "twinkle", "shiftStart"]
const still = (layer) => Object.fromEntries(Object.entries(layer).filter(([key]) => !MOTION_KEYS.includes(key)))

// Las capas de un fondo para una pantalla de width × height, de atrás hacia delante
export const buildLayers = (background, width, height) => {
    const layers = orbLayers(background, width, height)
    const generate = background.scene && GENERATORS[background.scene.type]
    if (generate) layers.push(...generate(background.scene, width, height, mulberry32(hashString(background.id))))
    return background.kind === "static" ? layers.map(still) : layers
}
