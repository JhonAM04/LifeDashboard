// Fuegos artificiales sobre toda la pantalla: cohetes que suben desde (originX, originY),
// explotan en el punto más alto y dejan chispas con estela. Se limpia solo al terminar.
const COLORS = ["#a78bfa", "#e879f9", "#22d3ee", "#34d399", "#fbbf24", "#fb7185"]
const GRAVITY = 0.16
const LAUNCHES = [
    { at: 0, vx: 0 },
    { at: 200, vx: -2.4 },
    { at: 400, vx: 2.4 },
    { at: 650, vx: -1.2 },
    { at: 850, vx: 1.2 },
]

const rand = (min, max) => Math.random() * (max - min) + min
const pick = (list) => list[Math.floor(Math.random() * list.length)]

export const launchFireworks = (originX, originY) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const dpr = window.devicePixelRatio || 1
    const width = window.innerWidth
    const height = window.innerHeight

    const canvas = document.createElement("canvas")
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999"
    document.body.appendChild(canvas)

    const ctx = canvas.getContext("2d")
    ctx.scale(dpr, dpr)

    const rockets = []
    const sparks = []
    const maxRise = Math.max(70, originY - 30)
    const startTime = performance.now()
    let launched = 0

    const explode = (x, y, color) => {
        const count = 70
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + rand(-0.06, 0.06)
            const speed = rand(1.5, 5.6)
            sparks.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1,
                decay: rand(0.011, 0.02),
                size: rand(1.4, 2.7),
                color: Math.random() < 0.2 ? "#ffffff" : color,
            })
        }
    }

    const tick = (now) => {
        const elapsed = now - startTime

        // Desvanece lo dibujado para dejar estela
        ctx.globalCompositeOperation = "destination-out"
        ctx.fillStyle = "rgba(0, 0, 0, 0.22)"
        ctx.fillRect(0, 0, width, height)
        ctx.globalCompositeOperation = "lighter"

        while (launched < LAUNCHES.length && elapsed >= LAUNCHES[launched].at) {
            const rise = Math.min(rand(150, 270), maxRise)
            rockets.push({
                x: originX,
                y: originY,
                vx: LAUNCHES[launched].vx,
                vy: -Math.sqrt(2 * GRAVITY * rise),
                color: pick(COLORS),
            })
            launched++
        }

        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i]
            r.x += r.vx
            r.y += r.vy
            r.vy += GRAVITY
            ctx.globalAlpha = 1
            ctx.fillStyle = "#ffffff"
            ctx.beginPath()
            ctx.arc(r.x, r.y, 2, 0, Math.PI * 2)
            ctx.fill()
            if (r.vy >= 0) {
                explode(r.x, r.y, r.color)
                rockets.splice(i, 1)
            }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i]
            s.vx *= 0.985
            s.vy = s.vy * 0.985 + 0.045
            s.x += s.vx
            s.y += s.vy
            s.life -= s.decay
            if (s.life <= 0) {
                sparks.splice(i, 1)
                continue
            }
            ctx.globalAlpha = s.life
            ctx.fillStyle = s.color
            ctx.beginPath()
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
            ctx.fill()
        }

        if (launched >= LAUNCHES.length && !rockets.length && !sparks.length) {
            canvas.remove()
            return
        }
        requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
}
