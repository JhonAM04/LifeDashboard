import { Link } from "react-router-dom"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import { Paths } from "../Routes/Route"
import { IMPORT_SETTINGS_TEXT } from "../Utils/Import"
import { IMPORT_CARD_SETTINGS_TEXT } from "../Utils/CardImport"

// Cada función nueva de ajustes se agrega aquí como un botón que lleva a su propia pantalla.
const OPTIONS = [
  {
    to: Paths.Import,
    icon: "bank",
    title: "Importar estado de cuenta",
    text: IMPORT_SETTINGS_TEXT,
  },
  {
    to: Paths.ImportCard,
    icon: "creditCard",
    title: "Importar tarjeta de crédito",
    text: IMPORT_CARD_SETTINGS_TEXT,
  },
  {
    to: Paths.Currency,
    icon: "globe",
    title: "Moneda",
    text: "Tu moneda principal y los tipos de cambio para registrar gastos e ingresos en otras monedas.",
  },
  {
    to: Paths.Appearance,
    icon: "palette",
    title: "Apariencia",
    text: "Elige el fondo, el tamaño, el color y el estilo de la letra, y activa el modo rendimiento.",
  },
  {
    to: Paths.Feedback,
    icon: "message",
    title: "Reportar problema o mejora",
    text: "Cuéntanos si algo falla o qué te gustaría que la app tuviera.",
  },
]

const SettingsView = () => (
  <div className="space-y-6">
    <header className="animate-rise motion-reduce:animate-none">
      <p className="text-sm text-white/55">Tu cuenta</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Ajustes</h1>
    </header>

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {OPTIONS.map((option, i) => (
        <Link
          key={option.to}
          to={option.to}
          className="group block rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
        >
          <GlassCard className="p-5 transition group-hover:bg-white/15" delay={60 + i * 60}>
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-violet-200">
                <Icon name={option.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold">{option.title}</h3>
                <p className="mt-0.5 text-sm text-white/55">{option.text}</p>
              </div>
              <span className="text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white/80">
                <Icon name="chevronRight" className="h-5 w-5" />
              </span>
            </div>
          </GlassCard>
        </Link>
      ))}
    </div>
  </div>
)

export default SettingsView
