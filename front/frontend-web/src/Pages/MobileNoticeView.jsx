import AnimatedBackground from "../Components/AnimatedBackground"
import Icon from "../Components/Icon"
import PhoneMockup from "../Components/MobileNotice/PhoneMockup"
import { APK_URL } from "../Platform/config"
import { DESKTOP_MIN_WIDTH } from "../Platform/useIsSmallScreen"

const FEATURES = [
  { icon: "wallet", title: "Finanzas", text: "Ingresos, gastos con IGV, ahorro y el presupuesto de cada mes." },
  { icon: "tasks", title: "Tareas", text: "Prioridades, vencimientos y fuegos artificiales al completarlas." },
  { icon: "repeat", title: "Suscripciones", text: "Cobros cada mes, automáticos o con tu confirmación." },
  { icon: "calendar", title: "Calendario", text: "Todo lo que pasa cada día, en un solo lugar." },
  { icon: "chart", title: "Gráficos", text: "Gastos por categoría, ahorro acumulado y tu avance del mes." },
]

const STEPS = [
  "Toca el botón y descarga el archivo APK.",
  "Ábrelo y, si Android lo pide, permite instalar apps desde esta fuente.",
  "Abre Life Dashboard e inicia sesión con tu cuenta.",
]

const glass =
  "rounded-3xl border border-white/20 bg-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-2xl backdrop-saturate-150"

// Página que reemplaza a toda la web en pantallas pequeñas (teléfonos y tablets): la web es para computadora y en el móvil se usa la app.
const MobileNoticeView = () => (
  <main className="relative min-h-screen overflow-x-hidden px-4 py-10 text-white sm:px-8">
    <AnimatedBackground />

    <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-12 md:grid-cols-2">
      <section className="animate-rise text-center motion-reduce:animate-none md:text-left">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-white/80 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Tu vida, en un solo lugar
        </span>

        <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Life{" "}
          <span className="bg-linear-to-r from-violet-300 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">Dashboard</span>
        </h1>

        <p className="mx-auto mt-4 max-w-md text-base text-white/70 md:mx-0">
          Desde el celular usa nuestra app. Por ahora está disponible <strong className="font-semibold text-white">solo para Android</strong>: descarga
          el APK e instálalo en minutos.
        </p>

        <div className="mt-7 flex flex-col items-center gap-3 md:items-start">
          {APK_URL ? (
            <a
              href={APK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-2xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 active:scale-[0.99]"
            >
              <Icon name="download" className="h-5 w-5" />
              Descargar APK para Android
            </a>
          ) : (
            <span className="flex cursor-not-allowed items-center gap-2.5 rounded-2xl border border-white/20 bg-white/10 px-7 py-3.5 text-base font-semibold text-white/60">
              <Icon name="download" className="h-5 w-5" />
              La descarga estará disponible pronto
            </span>
          )}
          <p className="text-xs text-white/50">Android 8 o superior · iPhone: todavía no disponible</p>
        </div>
      </section>

      <section className="animate-rise [animation-delay:150ms] motion-reduce:animate-none">
        <PhoneMockup />
      </section>

      <section className={`animate-rise p-6 [animation-delay:250ms] motion-reduce:animate-none md:col-span-2 ${glass}`}>
        <h2 className="text-lg font-semibold">Qué puedes hacer en la app</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-violet-200">
                <Icon name={feature.icon} className="h-5 w-5" />
              </span>
              <div>
                <p className="font-semibold">{feature.title}</p>
                <p className="mt-0.5 text-sm text-white/60">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`animate-rise p-6 [animation-delay:350ms] motion-reduce:animate-none md:col-span-2 ${glass}`}>
        <h2 className="text-lg font-semibold">Cómo instalarla</h2>
        <ol className="mt-4 space-y-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-start gap-3 text-sm text-white/80">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/80 text-xs font-bold">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-5 border-t border-white/10 pt-4 text-xs text-white/50">
          ¿Estás en una computadora? Amplía la ventana del navegador (más de {DESKTOP_MIN_WIDTH} px de ancho) para entrar a la versión web.
        </p>
      </section>
    </div>
  </main>
)

export default MobileNoticeView
