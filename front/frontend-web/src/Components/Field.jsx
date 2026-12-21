import Icon from "./Icon"

const Field = ({ id, label, hint, icon, trailing, as: Tag = "input", className = "", children, ...inputProps }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-white/80">
      {label}
      {hint && <span className="ml-1.5 text-xs font-normal text-white/40">{hint}</span>}
    </label>
    <div className="group relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/50 transition-colors group-focus-within:text-white">
        <Icon name={icon} className="h-[1.15rem] w-[1.15rem]" />
      </span>
      <Tag
        id={id}
        className={`w-full rounded-xl border border-white/20 bg-white/10 py-3 pl-11 pr-11 text-white placeholder-white/35 outline-none transition focus:border-white/50 focus:bg-white/15 focus:ring-4 focus:ring-violet-400/25 disabled:cursor-default ${
          Tag === "select" ? "scheme-dark cursor-pointer appearance-none" : ""
        } ${className}`}
        {...inputProps}
      >
        {children}
      </Tag>
      {Tag === "select" && (
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50">
          <Icon name="chevronDown" className="h-[1.15rem] w-[1.15rem]" />
        </span>
      )}
      {trailing}
    </div>
  </div>
)

export default Field
