import { useEffect, useState } from "react"
import useReducedMotion from "../Platform/useReducedMotion"

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

// Valor que sube de 0 a 1 con suavizado: sirve para dibujar los gráficos poco a poco al aparecer.
// Se mueve con un temporizador de React (no con el motor nativo) para que se vea igual en el teléfono y en la vista
// previa del navegador. Se reinicia cuando cambia restartKey (ej. al llegar datos nuevos).
export const useProgress = (duration = 900, delay = 0, restartKey: unknown = null) => {
  const reduced = useReducedMotion()
  // El avance guarda con qué restartKey se calculó: si cambia, vale 0 desde el primer cuadro (sin parpadeo).
  const [state, setState] = useState<{ key: unknown; value: number }>({ key: restartKey, value: 0 })

  useEffect(() => {
    if (reduced) return

    let frame = 0
    let start: number | null = null

    const tick = (now: number) => {
      if (start === null) start = now
      const t = Math.min((now - start) / duration, 1)
      setState({ key: restartKey, value: easeOutCubic(t) })
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(tick)
    }, delay)

    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [duration, delay, reduced, restartKey])

  if (reduced) return 1
  return state.key === restartKey ? state.value : 0
}

// Valor que va de 0 a 1 en bucle (un pulso). Úsalo solo en componentes pequeños: cada cuadro vuelve a dibujar a quien lo usa.
export const usePulse = (period = 1800) => {
  const reduced = useReducedMotion()
  const [pulse, setPulse] = useState(0)

  useEffect(() => {
    if (reduced) return

    let frame = 0
    const startedAt = Date.now()
    const tick = () => {
      setPulse(((Date.now() - startedAt) % period) / period)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [period, reduced])

  return pulse
}
