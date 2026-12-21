import { useId, useMemo } from "react"
import { buildLayers } from "../../Utils/Scenes"

// Dibuja un fondo del catálogo (Utils/Appearance.js) con sus figuras (Utils/Scenes.js) en SVG. Llena a su contenedor, que tiene que ser
// relativo o fijo y recortar lo que sobre. Sirve para el fondo de toda la página y para las miniaturas del selector.
//   width, height  tamaño de la pantalla para la que se generan las figuras (en la miniatura, uno de referencia que se reduce)
//   moving         las figuras se mueven; si no, se dibuja todo quieto en un solo SVG (más barato)

// Lo que necesita definir una capa antes de dibujarse: degradados
const Defs = ({ layer, id }) => {
  if (layer.kind === "glow") {
    return (
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={layer.color} stopOpacity={layer.opacity} />
          {/* Los globos de lava mantienen su color casi hasta el borde; las luces se desvanecen desde el centro */}
          {layer.hard && <stop offset="0.62" stopColor={layer.color} stopOpacity={layer.opacity} />}
          <stop offset="1" stopColor={layer.color} stopOpacity="0" />
        </radialGradient>
      </defs>
    )
  }
  if (layer.kind === "bars") {
    return (
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={layer.color} stopOpacity="0" />
          <stop offset="0.5" stopColor={layer.color} stopOpacity="1" />
          <stop offset="1" stopColor={layer.color} stopOpacity="0" />
        </linearGradient>
      </defs>
    )
  }
  if (layer.kind === "rays") {
    // Los rayos se desvanecen con la distancia al sol
    return (
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={layer.cx} cy={layer.cy} r={layer.length}>
          <stop offset="0" stopColor={layer.color} stopOpacity={layer.opacity} />
          <stop offset="1" stopColor={layer.color} stopOpacity="0" />
        </radialGradient>
      </defs>
    )
  }
  return null
}

const Shapes = ({ layer, id }) => {
  switch (layer.kind) {
    case "glow":
      return <circle cx={layer.cx} cy={layer.cy} r={layer.r} fill={`url(#${id})`} />
    case "disc":
      return <circle cx={layer.cx} cy={layer.cy} r={layer.r} fill={layer.color} opacity={layer.opacity} />
    case "dots":
      return (
        <g fill={layer.color} opacity={layer.opacity}>
          {layer.dots.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} opacity={dot.o} />
          ))}
        </g>
      )
    case "bars":
      return (
        <g fill={`url(#${id})`}>
          {layer.bars.map((bar, i) => (
            <rect key={i} x={bar.x} y={bar.y} width={bar.w} height={bar.h} opacity={bar.o} />
          ))}
        </g>
      )
    case "wave":
    case "ridge":
    case "shade":
      return <path d={layer.d} fill={layer.color} opacity={layer.opacity} />
    case "rays":
      return (
        <g fill={`url(#${id})`}>
          {layer.rays.map((ray, i) => (
            <polygon
              key={i}
              points={`${layer.cx},${layer.cy} ${layer.cx + layer.length * Math.cos(ray.a0)},${layer.cy + layer.length * Math.sin(ray.a0)} ${layer.cx + layer.length * Math.cos(ray.a1)},${layer.cy + layer.length * Math.sin(ray.a1)}`}
            />
          ))}
        </g>
      )
    default:
      return null
  }
}

// La capa con su copia (la que tapa el hueco cuando se desplaza una capa que se repite)
const Content = ({ layer, id, withCopy }) => (
  <>
    <Defs layer={layer} id={id} />
    <Shapes layer={layer} id={id} />
    {withCopy && layer.copy && (
      <g transform={`translate(${layer.copy.x} ${layer.copy.y})`}>
        <Shapes layer={layer} id={id} />
      </g>
    )}
  </>
)

// Capa en movimiento: cada una es su propio elemento para que el navegador la anime en la tarjeta gráfica sin volver a dibujarla
const MovingLayer = ({ layer, id, width, height }) => {
  // Luces y círculos: un SVG pequeño alrededor de la figura (no uno del tamaño de la pantalla por cada luciérnaga)
  if (layer.kind === "glow" || layer.kind === "disc") {
    const box = { left: layer.cx - layer.r, top: layer.cy - layer.r, width: layer.r * 2, height: layer.r * 2 }
    const style = { ...box }
    if (layer.motion) {
      style["--dx"] = `${layer.motion.dx}px`
      style["--dy"] = `${layer.motion.dy}px`
      style["--sc"] = layer.motion.scale
      style["--dur"] = `${layer.motion.duration * 2}s`
      style.animationDelay = `-${layer.motion.phase * layer.motion.duration * 2}s`
    }
    return (
      <svg
        className={`absolute ${layer.motion ? "orb-drift" : ""}`}
        style={style}
        viewBox={`${box.left} ${box.top} ${box.width} ${box.height}`}
        aria-hidden="true"
      >
        <Content layer={layer} id={id} />
      </svg>
    )
  }

  const style = { overflow: "visible" }
  let className = "absolute"
  let size = { left: 0, top: 0, width, height }
  let viewBox = `0 0 ${width} ${height}`

  if (layer.drift) {
    className += " layer-drift"
    style["--dx"] = `${layer.drift.dx}px`
    style["--dy"] = `${layer.drift.dy}px`
    style["--dur"] = `${layer.drift.duration}s`
  }
  if (layer.kind === "wave") {
    // La ola mide dos pantallas de ancho; si va hacia la derecha empieza una pantalla corrida a la izquierda
    size = { left: layer.shiftStart ?? 0, top: 0, width: width * 2, height }
    viewBox = `0 0 ${width * 2} ${height}`
  }
  if (layer.spin) {
    className += " layer-spin"
    style["--dur"] = `${layer.spin}s`
    style.transformOrigin = `${layer.cx}px ${layer.cy}px`
  }
  if (layer.twinkle) {
    className += " layer-twinkle"
    style["--twinkle"] = `${layer.twinkle}s`
  }

  return (
    <svg className={className} style={{ ...size, ...style }} viewBox={viewBox} aria-hidden="true">
      <Content layer={layer} id={id} withCopy />
    </svg>
  )
}

const BackgroundScene = ({ background, width, height, moving = false, gridSize = 48 }) => {
  const uid = useId().replace(/:/g, "")
  const layers = useMemo(() => buildLayers(background, width, height), [background, width, height])

  return (
    <>
      {moving ? (
        layers.map((layer, i) => <MovingLayer key={`${background.id}-${i}`} layer={layer} id={`${uid}-${i}`} width={width} height={height} />)
      ) : (
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {layers.map((layer, i) => (
            <g key={i}>
              <Content layer={layer} id={`${uid}-${i}`} />
            </g>
          ))}
        </svg>
      )}

      {background.grid && (
        // Cuadrícula tenue que se desvanece hacia los bordes
        <div
          className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
          style={{ backgroundSize: `${gridSize}px ${gridSize}px` }}
        />
      )}
    </>
  )
}

export default BackgroundScene
