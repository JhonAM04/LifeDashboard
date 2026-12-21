import useReducedMotion from "../../Platform/useReducedMotion"
import { SURFACE } from "./chartTheme"

// Punto del último valor: 8px, anillo del color de la superficie y un pulso suave.
const PulseDot = ({ cx, cy, color }) => {
  const reduced = useReducedMotion()
  if (cx == null || cy == null || Number.isNaN(cy)) return null

  return (
    <g>
      {!reduced && (
        <circle cx={cx} cy={cy} r={4} fill={color} opacity={0.5}>
          <animate attributeName="r" values="4;13" dur="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.5;0" dur="2s" repeatCount="indefinite" />
        </circle>
      )}
      <circle cx={cx} cy={cy} r={4.5} fill={color} stroke={SURFACE} strokeWidth={2} />
    </g>
  )
}

export default PulseDot
