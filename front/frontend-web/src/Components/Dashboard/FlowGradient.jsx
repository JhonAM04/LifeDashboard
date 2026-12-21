import useReducedMotion from "../../Platform/useReducedMotion"
import { lighten } from "./chartTheme"

// Degradado SVG que se desplaza lentamente para dar vida a barras, líneas y sectores.
// Va dentro de <defs>; se usa con fill="url(#id)" o stroke="url(#id)".
const FlowGradient = ({ id, color, horizontal = false, duration = 8 }) => {
  const reduced = useReducedMotion()

  return (
    <linearGradient id={id} x1="0" y1="0" x2={horizontal ? 1 : 0} y2={horizontal ? 0 : 1} spreadMethod="reflect">
      <stop offset="0%" stopColor={lighten(color, 0.42)} />
      <stop offset="60%" stopColor={color} />
      <stop offset="100%" stopColor={lighten(color, 0.2)} />
      {!reduced && (
        <animateTransform
          attributeName="gradientTransform"
          type="translate"
          values={horizontal ? "0 0; 0.5 0; 0 0" : "0 0; 0 0.5; 0 0"}
          keyTimes="0; 0.5; 1"
          calcMode="spline"
          keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
          dur={`${duration}s`}
          repeatCount="indefinite"
        />
      )}
    </linearGradient>
  )
}

export default FlowGradient
