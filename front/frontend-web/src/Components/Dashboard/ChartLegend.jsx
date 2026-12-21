// items: [{ label, color, shape: "bar" | "line", value? }]
const ChartLegend = ({ items }) => (
  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
    {items.map((item) => (
      <li key={item.label} className="flex items-center gap-2 text-xs text-white/70">
        <span
          className={item.shape === "line" ? "h-0.5 w-4 rounded-full" : "h-2.5 w-2.5 rounded-xs"}
          style={{ backgroundColor: item.color }}
        />
        {item.label}
        {item.value != null && <span className="font-semibold text-white">{item.value}</span>}
      </li>
    ))}
  </ul>
)

export default ChartLegend
