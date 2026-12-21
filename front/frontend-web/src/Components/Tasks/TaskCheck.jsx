// Casilla de completar. Al marcarla entrega su posición en pantalla (para los fuegos artificiales).
// Una vez marcada queda bloqueada: las tareas finalizadas no se reabren.
const TaskCheck = ({ checked, busy, label, onToggle }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    aria-label={label}
    title={checked ? "Tarea finalizada" : "Marcar como completada"}
    disabled={checked || busy}
    onClick={(e) => onToggle(e.currentTarget.getBoundingClientRect())}
    className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${
      checked
        ? "border-emerald-300/60 bg-emerald-500 text-white shadow-[0_0_14px_rgba(16,185,129,0.55)]"
        : "cursor-pointer border-white/40 bg-white/10 text-transparent hover:border-white/80 hover:bg-white/20 disabled:cursor-wait disabled:opacity-60"
    }`}
  >
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={checked ? 0 : 1}
        className="transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  </button>
)

export default TaskCheck
