// Tooltip de vidrio compartido. Cada gráfico decide sus filas con getRows(fila, etiqueta):
// [{ label, color, display }]. Los valores van en fuerte y los nombres en secundario.
const ChartTooltip = ({ active, payload, label, getRows, title }) => {
  if (!active || !payload?.length) return null

  const row = payload[0].payload
  const rows = getRows(row, label).filter((r) => r.display != null)
  if (!rows.length) return null

  const heading = title ? title(row, label) : label

  return (
    <div className="min-w-44 rounded-xl border border-white/25 bg-slate-950/80 px-3.5 py-2.5 text-xs shadow-xl shadow-black/40">
      {heading != null && <p className="mb-1.5 text-white/60">{heading}</p>}
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2.5">
            <span className="h-0.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
            <span className="text-white/65">{r.label}</span>
            <span className="ml-auto pl-5 text-sm font-semibold text-white">{r.display}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default ChartTooltip
