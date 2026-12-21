import { useCallback, useEffect, useRef, useState } from "react"
import { StyleSheet, useWindowDimensions, View } from "react-native"
import Svg, { Circle, Line } from "react-native-svg"
import { FIREWORKS_EVENT, FireworksPayload } from "../Platform/fireworks"
import useReducedMotion from "../Platform/useReducedMotion"
import { on } from "../Utils/Events"

type Rocket = { x: number; y: number; vx: number; vy: number; color: string }
type Spark = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; decay: number; size: number; color: string }

// Mismos colores, gravedad y lanzamientos que los fuegos artificiales de la web.
const COLORS = ["#a78bfa", "#e879f9", "#22d3ee", "#34d399", "#fbbf24", "#fb7185"]
const GRAVITY = 0.16
const SPARKS_PER_BURST = 52
const LAUNCHES = [
  { at: 0, vx: 0 },
  { at: 200, vx: -2.4 },
  { at: 400, vx: 2.4 },
  { at: 650, vx: -1.2 },
  { at: 850, vx: 1.2 },
]

const rand = (min: number, max: number) => Math.random() * (max - min) + min
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

// Una tanda: cohetes que suben desde (x, y), explotan en lo más alto y dejan chispas con estela. Avisa al terminar.
const Burst = ({ id, x, y, onDone }: { id: number; x: number; y: number; onDone: (id: number) => void }) => {
  const { width, height } = useWindowDimensions()
  const [frame, setFrame] = useState<{ rockets: Rocket[]; sparks: Spark[] }>({ rockets: [], sparks: [] })

  useEffect(() => {
    const rockets: Rocket[] = []
    const sparks: Spark[] = []
    const maxRise = Math.max(70, y - 30)
    let launched = 0
    let startTime: number | null = null
    let last = 0
    let raf = 0

    const explode = (ex: number, ey: number, color: string) => {
      for (let i = 0; i < SPARKS_PER_BURST; i++) {
        const angle = (Math.PI * 2 * i) / SPARKS_PER_BURST + rand(-0.06, 0.06)
        const speed = rand(1.5, 5.6)
        sparks.push({
          x: ex,
          y: ey,
          px: ex,
          py: ey,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          decay: rand(0.011, 0.02),
          size: rand(1.4, 2.7),
          color: Math.random() < 0.2 ? "#ffffff" : color,
        })
      }
    }

    const tick = (now: number) => {
      if (startTime === null) {
        startTime = now
        last = now
      }
      const elapsed = now - startTime
      // La física está pensada para 60 cuadros por segundo: se escala con el tiempo real para ir igual en pantallas de 120 Hz
      const step = Math.min((now - last) / 16.67, 3)
      last = now

      while (launched < LAUNCHES.length && elapsed >= LAUNCHES[launched].at) {
        const rise = Math.min(rand(150, 270), maxRise)
        rockets.push({ x, y, vx: LAUNCHES[launched].vx, vy: -Math.sqrt(2 * GRAVITY * rise), color: pick(COLORS) })
        launched++
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.x += r.vx * step
        r.y += r.vy * step
        r.vy += GRAVITY * step
        if (r.vy >= 0) {
          explode(r.x, r.y, r.color)
          rockets.splice(i, 1)
        }
      }

      const damping = Math.pow(0.985, step)
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]
        s.px = s.x
        s.py = s.y
        s.vx *= damping
        s.vy = s.vy * damping + 0.045 * step
        s.x += s.vx * step
        s.y += s.vy * step
        s.life -= s.decay * step
        if (s.life <= 0) sparks.splice(i, 1)
      }

      if (launched >= LAUNCHES.length && !rockets.length && !sparks.length) {
        onDone(id)
        return
      }

      setFrame({ rockets: rockets.map((r) => ({ ...r })), sparks: sparks.map((s) => ({ ...s })) })
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [id, x, y, onDone])

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {frame.rockets.map((r, i) => (
        <Circle key={`r${i}`} cx={r.x} cy={r.y} r={2.2} fill="#ffffff" />
      ))}
      {frame.sparks.map((s, i) => (
        <Line
          key={`s${i}`}
          x1={s.px}
          y1={s.py}
          x2={s.x}
          y2={s.y}
          stroke={s.color}
          strokeWidth={s.size * 1.5}
          strokeLinecap="round"
          opacity={Math.max(s.life, 0)}
        />
      ))}
    </Svg>
  )
}

// Dibuja los fuegos artificiales que se piden con launchFireworks desde cualquier pantalla.
const FireworksHost = () => {
  const reduced = useReducedMotion()
  const [bursts, setBursts] = useState<(FireworksPayload & { id: number })[]>([])
  const nextId = useRef(1)

  useEffect(
    () =>
      on(FIREWORKS_EVENT, (payload: FireworksPayload) => {
        if (reduced) return
        setBursts((list) => [...list.slice(-2), { ...payload, id: nextId.current++ }])
      }),
    [reduced],
  )

  const remove = useCallback((id: number) => setBursts((list) => list.filter((b) => b.id !== id)), [])

  return (
    <View pointerEvents="none" style={styles.host}>
      {bursts.map((burst) => (
        <Burst key={burst.id} id={burst.id} x={burst.x} y={burst.y} onDone={remove} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  host: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999 },
})

export default FireworksHost
