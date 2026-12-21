// Interruptor pequeño (solo la pastilla) para encender o apagar algo dentro de una tarjeta; el nombre va en aria-label.
const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    title={label}
    onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
      checked ? "bg-emerald-500" : "bg-white/20"
    }`}
  >
    <span
      className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`}
    />
  </button>
)

export default Toggle
