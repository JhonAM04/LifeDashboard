import { KINDS, KIND_ORDER } from "../../Utils/Calendar"

// Qué color es cada tipo de movimiento. Las rayitas siguen este mismo orden dentro de cada día.
const CalendarLegend = () => (
  <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/65" aria-label="Leyenda de colores">
    {KIND_ORDER.map((kind) => (
      <li key={kind} className="flex items-center gap-2">
        <span className="block h-1 w-5 rounded-full" style={{ backgroundColor: KINDS[kind].color }} />
        {KINDS[kind].label}
      </li>
    ))}
  </ul>
)

export default CalendarLegend
