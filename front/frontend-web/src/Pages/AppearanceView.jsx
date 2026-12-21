import { Link } from "react-router-dom"
import { toast } from "sonner"
import BackgroundScene from "../Components/Background/BackgroundScene"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import Switch from "../Components/Switch"
import { useAppearanceSettings } from "../Hooks/UseAppearance"
import { Paths } from "../Routes/Route"
import { BACKGROUNDS, FONTS, TEXT_COLORS, TEXT_SIZES } from "../Utils/Appearance"

const choice = (selected) =>
  `cursor-pointer rounded-2xl border p-3 text-left transition focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 ${
    selected ? "border-white/70 bg-white/20 shadow-lg shadow-black/30" : "border-white/15 bg-white/5 hover:bg-white/10"
  }`

const Section = ({ title, text, delay, children }) => (
  <GlassCard className="p-5 sm:p-6" delay={delay}>
    <h2 className="text-lg font-semibold">{title}</h2>
    {text && <p className="mt-1 text-sm text-white/55">{text}</p>}
    <div className="mt-4">{children}</div>
  </GlassCard>
)

// Miniatura de un fondo: el mismo dibujo que el fondo real, en pequeño y quieto
const BackgroundChoice = ({ background, selected, onSelect }) => (
  <button type="button" role="radio" aria-checked={selected} onClick={() => onSelect(background.id)} className={choice(selected)}>
    <span className="relative block aspect-16/10 overflow-hidden rounded-xl border border-white/15" style={{ backgroundColor: background.base }}>
      {/* Miniatura: el fondo generado para una pantalla de referencia de 1280 × 800 y reducido */}
      <BackgroundScene background={background} width={1280} height={800} gridSize={12} />
      {selected && (
        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
          <Icon name="check" className="h-4 w-4" />
        </span>
      )}
    </span>
    <span className="mt-2 block text-sm font-medium">{background.name}</span>
  </button>
)

const BackgroundGroup = ({ title, backgrounds, selectedId, onSelect }) => (
  <div role="radiogroup" aria-label={title}>
    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/50">{title}</h3>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {backgrounds.map((background) => (
        <BackgroundChoice key={background.id} background={background} selected={background.id === selectedId} onSelect={onSelect} />
      ))}
    </div>
  </div>
)

// Cambia el fondo, el tamaño, el color y el estilo de la letra, y el modo rendimiento. Todo se ve al instante y se guarda en la cuenta.
const AppearanceView = () => {
  const { appearance, update, reset } = useAppearanceSettings(() =>
    toast.error("No se pudo guardar en tu cuenta", { id: "appearance-save", description: "El cambio se ve en este equipo, pero no en tus otros dispositivos." }),
  )

  const handleReset = () => {
    reset()
    toast.success("Apariencia restablecida")
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <Link
          to={Paths.Settings}
          className="inline-flex items-center gap-1 text-sm text-white/55 transition hover:text-white focus:outline-none focus-visible:underline"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Ajustes
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Apariencia</h1>
        <p className="mt-1 text-sm text-white/55">Los cambios se ven al instante y se guardan en tu cuenta: los verás igual en la web y en la app.</p>
      </header>

      <Section title="Fondo" text="Elige el fondo de toda la app. Los animados se mueven despacio; los estáticos se quedan quietos." delay={60}>
        <div className="space-y-5">
          <BackgroundGroup
            title="Animados"
            backgrounds={BACKGROUNDS.filter((b) => b.kind === "animated")}
            selectedId={appearance.background}
            onSelect={(background) => update({ background })}
          />
          <BackgroundGroup
            title="Estáticos"
            backgrounds={BACKGROUNDS.filter((b) => b.kind === "static")}
            selectedId={appearance.background}
            onSelect={(background) => update({ background })}
          />
        </div>
      </Section>

      <Section title="Tamaño de letra" text="Agranda o achica todo el texto de la app." delay={120}>
        <div role="radiogroup" aria-label="Tamaño de letra" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TEXT_SIZES.map((size) => (
            <button
              key={size.id}
              type="button"
              role="radio"
              aria-checked={size.id === appearance.textSize}
              onClick={() => update({ textSize: size.id })}
              className={`${choice(size.id === appearance.textSize)} flex flex-col items-center gap-1 py-4`}
            >
              {/* Tamaño en px para que cada muestra conserve el suyo aunque cambie el tamaño de toda la página */}
              <span className="font-semibold leading-none" style={{ fontSize: `${22 * size.scale}px` }}>
                Aa
              </span>
              <span className="text-xs text-white/60">{size.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Color de letra" text="Colores claros elegidos para que siempre se lea bien sobre cualquier fondo." delay={180}>
        <div role="radiogroup" aria-label="Color de letra" className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {TEXT_COLORS.map((color) => (
            <button
              key={color.id}
              type="button"
              role="radio"
              aria-checked={color.id === appearance.textColor}
              onClick={() => update({ textColor: color.id })}
              className={`${choice(color.id === appearance.textColor)} flex flex-col items-center gap-2 py-3`}
            >
              <span className="h-8 w-8 rounded-full border border-white/40" style={{ backgroundColor: color.hex }} />
              <span className="text-xs text-white/60">{color.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Estilo de letra" delay={240}>
        <div role="radiogroup" aria-label="Estilo de letra" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FONTS.map((font) => (
            <button
              key={font.id}
              type="button"
              role="radio"
              aria-checked={font.id === appearance.fontFamily}
              onClick={() => update({ fontFamily: font.id })}
              className={choice(font.id === appearance.fontFamily)}
            >
              <span className="block text-2xl font-semibold leading-tight" style={font.css ? { fontFamily: font.css } : undefined}>
                Aa
              </span>
              <span className="mt-1 block text-sm text-white/80" style={font.css ? { fontFamily: font.css } : undefined}>
                Gastos del mes S/ 1,234.50
              </span>
              <span className="mt-1 block text-xs text-white/50">{font.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Rendimiento" delay={300}>
        <Switch
          checked={appearance.performanceMode}
          onChange={(performanceMode) => update({ performanceMode })}
          label="Modo rendimiento"
          description="El fondo se queda quieto y las tarjetas no se desenfocan. Úsalo si tu equipo va lento o para ahorrar batería."
        />
      </Section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleReset}
          className="cursor-pointer rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium transition hover:bg-white/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
        >
          Restablecer
        </button>
      </div>
    </div>
  )
}

export default AppearanceView
