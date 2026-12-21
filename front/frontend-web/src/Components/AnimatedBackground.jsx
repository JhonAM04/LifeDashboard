import { useAppearance } from "../Hooks/UseAppearance"
import { backgroundById, isMoving } from "../Utils/Appearance"
import BackgroundScene from "./Background/BackgroundScene"
import useViewportSize from "./Background/useViewportSize"

// El fondo de siempre (aurora), tal como era: orbes desenfocados con CSS. Se conserva así para que quien no cambie nada lo vea igual.
const Aurora = ({ moving }) => (
  <>
    <div className={`absolute -left-32 -top-32 h-136 w-136 rounded-full bg-violet-600/60 blur-3xl ${moving ? "animate-orb-a motion-reduce:animate-none" : ""}`} />
    <div className={`absolute -bottom-40 -right-32 h-152 w-152 rounded-full bg-cyan-500/50 blur-3xl ${moving ? "animate-orb-b motion-reduce:animate-none" : ""}`} />
    <div className={`absolute bottom-0 left-1/3 h-120 w-120 rounded-full bg-fuchsia-600/40 blur-3xl ${moving ? "animate-orb-c motion-reduce:animate-none" : ""}`} />
    <div className={`absolute right-1/4 top-10 h-72 w-72 rounded-full bg-emerald-400/30 blur-3xl ${moving ? "animate-orb-b motion-reduce:animate-none" : ""}`} />

    {/* Cuadrícula tenue que se desvanece hacia los bordes */}
    <div
      className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] bg-size-[48px_48px] mask-[radial-gradient(ellipse_at_center,black_30%,transparent_75%)]"
    />
  </>
)

// Fondo de toda la página: el que eligió el usuario en Ajustes → Apariencia (el de siempre si no eligió ninguno).
// En modo rendimiento, o si el sistema pidió reducir el movimiento, se queda quieto.
const AnimatedBackground = () => {
  const { background: id, performanceMode } = useAppearance()
  const background = backgroundById(id)
  const moving = isMoving(background, performanceMode, false)
  const { width, height } = useViewportSize()

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ backgroundColor: background.base }} aria-hidden="true">
      {background.id === "aurora" ? (
        <Aurora moving={moving} />
      ) : (
        <BackgroundScene background={background} width={width} height={height} moving={moving} />
      )}
    </div>
  )
}

export default AnimatedBackground
