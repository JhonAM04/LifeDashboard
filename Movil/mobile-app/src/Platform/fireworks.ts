import { emit } from "../Utils/Events"

// Fuegos artificiales al completar una tarea. Igual que en la web, quien los pide solo da el punto de origen
// (x, y en la pantalla); el componente FireworksHost, montado en la raíz de la app, los dibuja.
export const FIREWORKS_EVENT = "fireworks:launch"

export type FireworksPayload = { x: number; y: number }

export const launchFireworks = (originX: number, originY: number) =>
  emit(FIREWORKS_EVENT, { x: originX, y: originY } satisfies FireworksPayload)
