// Selector segmentado con indicador deslizante. options: [{ value, label }]
const Segmented = ({ options, value, onChange, label }) => {
  const index = Math.max(0, options.findIndex((o) => o.value === value))

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid rounded-xl border border-white/15 bg-black/20 p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        className="absolute inset-y-1 left-1 rounded-lg bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-transform duration-300 ease-out"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={`relative z-10 cursor-pointer rounded-lg py-2 text-sm font-medium transition-colors ${
            option.value === value ? "text-white" : "text-white/55 hover:text-white/80"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export default Segmented
