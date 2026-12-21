// Interruptor con título y descripción opcional.
const Switch = ({ checked, onChange, label, description }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:bg-white/10"
  >
    <span className="min-w-0">
      <span className="block text-sm font-medium text-white/90">{label}</span>
      {description && <span className="mt-0.5 block text-xs text-white/50">{description}</span>}
    </span>
    <span
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-white/20"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </span>
  </button>
)

export default Switch
