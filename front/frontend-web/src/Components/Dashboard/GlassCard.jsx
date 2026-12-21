// Contenedor de vidrio, el mismo efecto de la tarjeta del login.
const GlassCard = ({ children, className = "", delay = 0, ...props }) => (
  <section
    className={`relative min-w-0 animate-rise rounded-3xl border border-white/20 bg-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-2xl backdrop-saturate-150 motion-reduce:animate-none ${className}`}
    style={{ animationDelay: `${delay}ms` }}
    {...props}
  >
    <div className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/20 via-white/5 to-transparent" />
    <div className="relative">{children}</div>
  </section>
)

export default GlassCard
