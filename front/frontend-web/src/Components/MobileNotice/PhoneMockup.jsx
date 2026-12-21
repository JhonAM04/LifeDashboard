import Icon from "../Icon"

// Los mismos colores que usa el calendario de la app para cada tipo de movimiento.
const COLORS = { high: "#c64817", medium: "#b68e06", low: "#0292ea", expense: "#d53bba", income: "#0aa584", subscription: "#6e53fc" }

const BARS = [38, 62, 46, 80, 58, 92, 70]

const DAYS = [
  { label: "L", day: 5, today: true, marks: [COLORS.high, COLORS.medium, COLORS.expense, COLORS.income, COLORS.subscription] },
  { label: "M", day: 6, marks: [COLORS.high] },
  { label: "M", day: 7, marks: [COLORS.low, COLORS.expense] },
  { label: "J", day: 8, marks: [] },
  { label: "V", day: 9, marks: [COLORS.medium] },
  { label: "S", day: 10, marks: [] },
  { label: "D", day: 11, marks: [COLORS.income] },
]

const TASKS = [
  { title: "Pagar el recibo de luz", color: COLORS.high, done: false },
  { title: "Llamar al banco", color: COLORS.medium, done: true },
  { title: "Entregar informe", color: COLORS.low, done: false },
]

const card = "rounded-2xl border border-white/15 bg-white/10 p-2.5"

// Un teléfono dibujado con HTML y CSS que muestra una versión en miniatura de la app (resumen, tareas y calendario).
// No usa imágenes: se ve nítido en cualquier pantalla y respeta los colores de la marca.
const PhoneMockup = () => (
  <div
    role="img"
    aria-label="Vista previa de la aplicación en un teléfono: resumen de finanzas, tareas del día y calendario"
    className="relative mx-auto aspect-9/19 w-60 animate-glass-float rounded-[2.6rem] border-[7px] border-slate-700 bg-slate-950 shadow-[0_30px_80px_-10px_rgba(124,58,237,0.55),0_0_0_1px_rgba(255,255,255,0.12)] motion-reduce:animate-none sm:w-64"
  >
    {/* Botones laterales */}
    <span className="absolute -right-2.25 top-24 h-12 w-0.75 rounded-r bg-slate-700" aria-hidden="true" />
    <span className="absolute -left-2.25 top-20 h-8 w-0.75 rounded-l bg-slate-700" aria-hidden="true" />
    <span className="absolute -left-2.25 top-32 h-12 w-0.75 rounded-l bg-slate-700" aria-hidden="true" />

    <div className="relative h-full w-full overflow-hidden rounded-[2.05rem] bg-slate-950">
      {/* Fondo con los resplandores de la app */}
      <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-violet-600/60 blur-2xl" />
      <div className="absolute -bottom-12 -right-10 h-44 w-44 rounded-full bg-cyan-500/45 blur-2xl" />
      <div className="absolute bottom-10 left-6 h-32 w-32 rounded-full bg-fuchsia-600/35 blur-2xl" />

      {/* Cámara */}
      <span className="absolute left-1/2 top-2 z-20 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />

      <div className="relative z-10 flex h-full flex-col gap-2 px-3 pb-16 pt-8 text-white">
        <div>
          <p className="text-[9px] text-white/55">Resumen de octubre</p>
          <p className="text-[15px] font-bold leading-tight">Hola, Jhon</p>
        </div>

        <div className={card}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[8px] text-white/55">Balance del mes</p>
              <p className="text-[15px] font-bold leading-tight">S/ 4,992.40</p>
            </div>
            <span className="rounded-full border border-emerald-300/30 bg-emerald-500/15 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-200">
              +12 %
            </span>
          </div>
          <div className="mt-2 flex h-9 items-end gap-1">
            {BARS.map((height, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-sm bg-linear-to-t from-violet-500 to-cyan-300"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>

        <div className={card}>
          <p className="mb-1.5 text-[9px] font-semibold text-white/80">Tareas de hoy</p>
          <ul className="space-y-1.5">
            {TASKS.map((task) => (
              <li key={task.title} className="flex items-center gap-1.5">
                <span className="h-4 w-0.75 rounded-full" style={{ backgroundColor: task.color }} />
                <Icon name="check" className={`h-3 w-3 shrink-0 ${task.done ? "text-emerald-300" : "text-white/35"}`} />
                <span className={`truncate text-[9px] ${task.done ? "text-white/40 line-through" : "text-white/90"}`}>{task.title}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={card}>
          <p className="mb-1.5 text-[9px] font-semibold text-white/80">Calendario</p>
          <div className="grid grid-cols-7 gap-0.5">
            {DAYS.map((d, i) => (
              <div
                key={i}
                className={`flex h-10 flex-col items-center rounded-md border px-0.5 pt-0.5 ${
                  d.today ? "border-white/60 bg-[#2b2257]" : "border-white/10 bg-[#1c1636]"
                }`}
              >
                <span className="text-[6px] text-white/45">{d.label}</span>
                <span className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-bold ${d.today ? "bg-violet-500" : ""}`}>
                  {d.day}
                </span>
                <span className="mt-auto flex w-full flex-col gap-px pb-0.5">
                  {d.marks.map((color) => (
                    <span key={color} className="block h-px w-full rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Barra de navegación flotante */}
      <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">
        <div className="flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2 py-1.5 backdrop-blur-md">
          {["home", "tasks", "wallet", "calendar", "user"].map((name, i) => (
            <span
              key={name}
              className={`flex h-6 w-6 items-center justify-center rounded-full ${i === 0 ? "bg-white/25 text-white" : "text-white/60"}`}
            >
              <Icon name={name} className="h-3.5 w-3.5" />
            </span>
          ))}
        </div>
      </div>
    </div>
  </div>
)

export default PhoneMockup
