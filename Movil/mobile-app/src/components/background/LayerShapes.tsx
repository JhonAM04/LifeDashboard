import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from "react-native-svg"

// Una capa de un fondo (las genera Utils/Scenes.js). Los campos dependen de su tipo (kind).
export type SceneLayer = {
  kind: "glow" | "disc" | "dots" | "bars" | "wave" | "ridge" | "rays" | "shade"
  cx?: number
  cy?: number
  r?: number
  color?: string
  opacity?: number
  hard?: boolean
  dots?: { x: number; y: number; r: number; o: number }[]
  bars?: { x: number; y: number; w: number; h: number; o: number }[]
  d?: string
  length?: number
  rays?: { a0: number; a1: number }[]
  motion?: { dx: number; dy: number; scale: number; duration: number; phase: number } | null
  drift?: { dx: number; dy: number; duration: number } | null
  copy?: { x: number; y: number } | null
  spin?: number
  twinkle?: number
  shiftStart?: number
}

// Los degradados que necesita una capa antes de dibujarse (cada capa tiene el suyo, con su id)
export const LayerDefs = ({ layer, id }: { layer: SceneLayer; id: string }) => {
  if (layer.kind === "glow") {
    // Los globos de lava mantienen su color casi hasta el borde (un punto intermedio más); las luces se desvanecen desde el centro
    const offsets = layer.hard ? [0, 0.62, 1] : [0, 1]
    return (
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          {offsets.map((offset) => (
            <Stop key={offset} offset={offset} stopColor={layer.color} stopOpacity={offset === 1 ? 0 : layer.opacity} />
          ))}
        </RadialGradient>
      </Defs>
    )
  }
  if (layer.kind === "bars") {
    return (
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={layer.color} stopOpacity={0} />
          <Stop offset="0.5" stopColor={layer.color} stopOpacity={1} />
          <Stop offset="1" stopColor={layer.color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
    )
  }
  if (layer.kind === "rays") {
    // Los rayos se desvanecen con la distancia al sol
    return (
      <Defs>
        <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={layer.cx} cy={layer.cy} r={layer.length}>
          <Stop offset="0" stopColor={layer.color} stopOpacity={layer.opacity} />
          <Stop offset="1" stopColor={layer.color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
    )
  }
  return null
}

export const LayerShapes = ({ layer, id, withCopy = false }: { layer: SceneLayer; id: string; withCopy?: boolean }) => {
  const shapes = (() => {
    switch (layer.kind) {
      case "glow":
        return <Circle cx={layer.cx} cy={layer.cy} r={layer.r} fill={`url(#${id})`} />
      case "disc":
        return <Circle cx={layer.cx} cy={layer.cy} r={layer.r} fill={layer.color} opacity={layer.opacity} />
      case "dots":
        return (
          <G fill={layer.color} opacity={layer.opacity}>
            {layer.dots!.map((dot, i) => (
              <Circle key={i} cx={dot.x} cy={dot.y} r={dot.r} opacity={dot.o} />
            ))}
          </G>
        )
      case "bars":
        return (
          <G fill={`url(#${id})`}>
            {layer.bars!.map((bar, i) => (
              <Rect key={i} x={bar.x} y={bar.y} width={bar.w} height={bar.h} opacity={bar.o} />
            ))}
          </G>
        )
      case "wave":
      case "ridge":
      case "shade":
        return <Path d={layer.d} fill={layer.color} opacity={layer.opacity} />
      case "rays":
        return (
          <G fill={`url(#${id})`}>
            {layer.rays!.map((ray, i) => (
              <Polygon
                key={i}
                points={`${layer.cx},${layer.cy} ${layer.cx! + layer.length! * Math.cos(ray.a0)},${layer.cy! + layer.length! * Math.sin(ray.a0)} ${layer.cx! + layer.length! * Math.cos(ray.a1)},${layer.cy! + layer.length! * Math.sin(ray.a1)}`}
              />
            ))}
          </G>
        )
      default:
        return null
    }
  })()

  return (
    <>
      {shapes}
      {/* La copia que tapa el hueco cuando una capa que se repite se desplaza */}
      {withCopy && layer.copy ? <G transform={`translate(${layer.copy.x} ${layer.copy.y})`}>{shapes}</G> : null}
    </>
  )
}

// Todas las capas en un solo SVG, quietas (miniaturas del selector)
export const StaticScene = ({ layers, width, height, idPrefix }: { layers: SceneLayer[]; width: number; height: number; idPrefix: string }) => (
  <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice">
    {layers.map((layer, i) => (
      <G key={i}>
        <LayerDefs layer={layer} id={`${idPrefix}-${i}`} />
        <LayerShapes layer={layer} id={`${idPrefix}-${i}`} />
      </G>
    ))}
  </Svg>
)
