import { ReactNode, useEffect, useState } from "react"
import { Animated, Easing, View } from "react-native"
import Svg from "react-native-svg"
import { LayerDefs, LayerShapes, SceneLayer } from "./LayerShapes"

// Dibuja las capas de un fondo (Utils/Scenes.js) y las mueve. Pensado para que el teléfono no se ahogue:
//  - El movimiento lo hace el motor nativo (useNativeDriver): la capa se dibuja una vez y solo se desplaza.
//  - En Android cada SVG ocupa memoria según su tamaño, así que los SVG se dibujan a menor resolución (ScaledSvg) y recortados a la
//    zona que ocupa la figura, y se amplían al mostrarlos. Son formas suaves, no se nota.
//  - Las estrellas son vistas sueltas, sin SVG (no cuestan memoria).

type Box = { x: number; y: number; w: number; h: number }

// Progreso 0→1 en bucle con el motor nativo. yoyo: va y vuelve (luces); si no, recorre y empieza de nuevo (capas que se repiten).
// phase: en qué punto del recorrido empieza (para que no vayan todas a la vez).
const useProgress = (enabled: boolean, seconds: number, yoyo: boolean, phase = 0) => {
  const [progress] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (!enabled) {
      progress.setValue(0)
      return
    }
    const ms = Math.max(1, seconds) * 1000
    const easing = yoyo ? Easing.inOut(Easing.sin) : Easing.linear
    const timing = (toValue: number, duration: number) => Animated.timing(progress, { toValue, duration, easing, useNativeDriver: true })
    let loop: Animated.CompositeAnimation | null = null
    let first: Animated.CompositeAnimation | null = null

    const run = () => {
      loop = Animated.loop(yoyo ? Animated.sequence([timing(1, ms), timing(0, ms)]) : timing(1, ms))
      loop.start()
    }

    if (yoyo && phase > 0) {
      progress.setValue(phase)
      first = timing(1, ms * (1 - phase))
      first.start(({ finished }) => finished && run())
    } else {
      progress.setValue(0)
      run()
    }

    return () => {
      first?.stop()
      loop?.stop()
    }
  }, [enabled, seconds, yoyo, phase, progress])

  return progress
}

const range = (progress: Animated.Value, from: number, to: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [from, to] })

// Zona que ocupa un path (se lee de sus coordenadas "x,y")
const pathBox = (d: string): Box => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const m of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
    const x = Number(m[1]), y = Number(m[2])
    minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y)
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

// La capa dibujada en un SVG pequeño (box × scale) que luego se agranda a su tamaño real
const ScaledSvg = ({ layer, id, box, scale, withCopy = false }: { layer: SceneLayer; id: string; box: Box; scale: number; withCopy?: boolean }) => {
  const w = Math.max(1, Math.round(box.w * scale))
  const h = Math.max(1, Math.round(box.h * scale))
  return (
    <View pointerEvents="none" style={{ width: w, height: h, transformOrigin: "top left", transform: [{ scaleX: box.w / w }, { scaleY: box.h / h }] }}>
      <Svg width={w} height={h} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
        <LayerDefs layer={layer} id={id} />
        <LayerShapes layer={layer} id={id} withCopy={withCopy} />
      </Svg>
    </View>
  )
}

const place = (box: Box) => ({ position: "absolute" as const, left: box.x, top: box.y, width: box.w, height: box.h })

// Cuánto se reduce el SVG de una luz según su tamaño (las grandes son muy suaves y aguantan más reducción)
const glowScale = (diameter: number) => (diameter > 500 ? 0.2 : diameter > 260 ? 0.3 : diameter > 120 ? 0.5 : 0.8)

const GlowLayer = ({ layer, id, moving }: { layer: SceneLayer; id: string; moving: boolean }) => {
  const motion = layer.motion
  const progress = useProgress(moving && !!motion, motion?.duration ?? 1, true, motion?.phase ?? 0)
  const r = layer.r!
  const box = { x: layer.cx! - r, y: layer.cy! - r, w: r * 2, h: r * 2 }
  const transform = motion
    ? [{ translateX: range(progress, 0, motion.dx) }, { translateY: range(progress, 0, motion.dy) }, { scale: range(progress, 1, motion.scale) }]
    : undefined
  return (
    <Animated.View pointerEvents="none" style={[place(box), transform ? { transform } : null]}>
      <ScaledSvg layer={layer} id={id} box={box} scale={glowScale(box.w)} />
    </Animated.View>
  )
}

// Un círculo liso (sol, luna)
const DiscLayer = ({ layer }: { layer: SceneLayer }) => (
  <View
    pointerEvents="none"
    style={{
      position: "absolute",
      left: layer.cx! - layer.r!,
      top: layer.cy! - layer.r!,
      width: layer.r! * 2,
      height: layer.r! * 2,
      borderRadius: layer.r!,
      backgroundColor: layer.color,
      opacity: layer.opacity,
    }}
  />
)

// Estrellas: vistas sueltas que suben juntas (y parpadean); la copia desplazada cubre el hueco para que el bucle no tenga salto
const DotsLayer = ({ layer, width, height, moving }: { layer: SceneLayer; width: number; height: number; moving: boolean }) => {
  const drift = layer.drift
  const move = useProgress(moving && !!drift, drift?.duration ?? 1, false)
  const blink = useProgress(moving && !!layer.twinkle, layer.twinkle ?? 1, true)
  const offsets = moving && drift && layer.copy ? [0, layer.copy.y] : [0]

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width,
        height,
        opacity: layer.twinkle && moving ? range(blink, 0.4, 1) : 1,
        transform: drift ? [{ translateY: range(move, 0, drift.dy) }] : undefined,
      }}
    >
      {offsets.map((offset) =>
        layer.dots!.map((dot, i) => (
          <View
            key={`${offset}-${i}`}
            style={{
              position: "absolute",
              left: dot.x - dot.r,
              top: dot.y + offset - dot.r,
              width: dot.r * 2,
              height: dot.r * 2,
              borderRadius: dot.r,
              backgroundColor: layer.color,
              opacity: dot.o * (layer.opacity ?? 1),
            }}
          />
        )),
      )}
    </Animated.View>
  )
}

// Chorros de agua y olas: capas que recorren una distancia en línea recta y vuelven a empezar
const DriftLayer = ({ layer, id, height, moving }: { layer: SceneLayer; id: string; height: number; moving: boolean }) => {
  const drift = layer.drift
  const progress = useProgress(moving && !!drift, drift?.duration ?? 1, false)

  let box: Box
  if (layer.kind === "wave") {
    const path = pathBox(layer.d!)
    box = { ...path, x: path.x + (layer.shiftStart ?? 0) }
  } else {
    const xs = layer.bars!.flatMap((bar) => [bar.x, bar.x + bar.w])
    const minY = Math.min(0, layer.copy?.y ?? 0)
    const maxY = height + Math.max(0, layer.copy?.y ?? 0)
    box = { x: Math.min(...xs) - 2, y: minY, w: Math.max(...xs) - Math.min(...xs) + 4, h: maxY - minY }
  }
  // El SVG usa las coordenadas del mundo: su zona de dibujo se corre lo mismo que se corrió la capa
  const view = layer.kind === "wave" ? { ...box, x: box.x - (layer.shiftStart ?? 0) } : box
  const transform = drift ? [{ translateX: range(progress, 0, drift.dx) }, { translateY: range(progress, 0, drift.dy) }] : undefined

  return (
    <Animated.View pointerEvents="none" style={[place(box), transform ? { transform } : null]}>
      <ScaledSvg layer={layer} id={id} box={view} scale={0.5} withCopy={layer.kind === "bars"} />
    </Animated.View>
  )
}

// Rayos de sol: una vuelta completa alrededor del sol. El SVG cubre el círculo que barren los rayos, para que al girar no se recorten.
const RaysLayer = ({ layer, id, width, height, moving }: { layer: SceneLayer; id: string; width: number; height: number; moving: boolean }) => {
  const progress = useProgress(moving && !!layer.spin, layer.spin ?? 1, false)
  const cx = layer.cx!
  const cy = layer.cy!
  const radius = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))
  const box = { x: cx - radius, y: cy - radius, w: radius * 2, h: radius * 2 }
  const rotate = layer.spin ? progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) : "0deg"
  return (
    <Animated.View pointerEvents="none" style={[place(box), { transform: [{ rotate }] }]}>
      <ScaledSvg layer={layer} id={id} box={box} scale={0.25} />
    </Animated.View>
  )
}

// Montañas y rocas: quietas
const StaticPath = ({ layer, id }: { layer: SceneLayer; id: string }) => {
  const box = pathBox(layer.d!)
  return (
    <View pointerEvents="none" style={place(box)}>
      <ScaledSvg layer={layer} id={id} box={box} scale={0.5} />
    </View>
  )
}

type Props = { layers: SceneLayer[]; width: number; height: number; moving: boolean; idPrefix: string }

const SceneLayers = ({ layers, width, height, moving, idPrefix }: Props): ReactNode =>
  layers.map((layer, i) => {
    const id = `${idPrefix}-${i}`
    switch (layer.kind) {
      case "glow":
        return <GlowLayer key={id} layer={layer} id={id} moving={moving} />
      case "disc":
        return <DiscLayer key={id} layer={layer} />
      case "dots":
        return <DotsLayer key={id} layer={layer} width={width} height={height} moving={moving} />
      case "bars":
      case "wave":
        return <DriftLayer key={id} layer={layer} id={id} height={height} moving={moving} />
      case "rays":
        return <RaysLayer key={id} layer={layer} id={id} width={width} height={height} moving={moving} />
      case "ridge":
      case "shade":
        return <StaticPath key={id} layer={layer} id={id} />
      default:
        return null
    }
  })

export default SceneLayers
