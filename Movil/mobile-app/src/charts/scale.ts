export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

// Eje con números redondos: para un máximo de 2,830 devuelve 0, 1000, 2000, 3000.
export const niceScale = (max: number, count = 4) => {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] }

  const rough = max / count
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude
  const top = Math.ceil(max / step) * step

  const ticks: number[] = []
  for (let value = 0; value <= top + step / 2; value += step) ticks.push(Math.round(value * 100) / 100)
  return { max: top, ticks }
}

// Mezcla un color hex con blanco: lighten("#059669", 0.4)
export const lighten = (hex: string, amount: number) => {
  const value = parseInt(hex.slice(1), 16)
  const channel = (shift: number) => {
    const c = (value >> shift) & 255
    return Math.round(c + (255 - c) * amount)
  }
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`
}
