import { ReactNode, useState } from "react"
import { Pressable, ScrollView, StyleSheet, View } from "react-native"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import { colors, fontSize } from "../theme"
import Text from "../components/AppText"

export type LegendItem = { label: string; color: string; shape?: "bar" | "line"; value?: string }

export type TableColumn = { key: string; label: string; align?: "right"; format?: (value: never) => string }

type Props = {
  title: string
  subtitle?: string
  legend?: LegendItem[]
  // Vista de tabla equivalente al gráfico (los valores no dependen solo de tocar el gráfico)
  table?: { columns: TableColumn[]; rows: Record<string, unknown>[] }
  empty?: boolean
  emptyText?: string
  // Controles bajo el título (por ejemplo el selector de periodo)
  controls?: ReactNode
  children: ReactNode
}

const Legend = ({ items }: { items: LegendItem[] }) => (
  <View style={styles.legend}>
    {items.map((item) => (
      <View key={item.label} style={styles.legendItem}>
        <View style={[item.shape === "line" ? styles.keyLine : styles.keyBar, { backgroundColor: item.color }]} />
        <Text style={styles.legendText}>{item.label}</Text>
        {item.value != null && <Text style={styles.legendValue}>{item.value}</Text>}
      </View>
    ))}
  </View>
)

const DataTable = ({ columns, rows }: { columns: TableColumn[]; rows: Record<string, unknown>[] }) => (
  <ScrollView style={styles.table} nestedScrollEnabled showsVerticalScrollIndicator={false}>
    <View style={[styles.tr, styles.thead]}>
      {columns.map((c) => (
        <Text key={c.key} style={[styles.th, c.align === "right" && styles.right]}>
          {c.label}
        </Text>
      ))}
    </View>
    {rows.map((row, i) => (
      <View key={i} style={styles.tr}>
        {columns.map((c) => (
          <Text key={c.key} style={[styles.td, c.align === "right" && styles.right]} numberOfLines={1}>
            {c.format ? (c.format as (v: unknown) => string)(row[c.key]) : String(row[c.key] ?? "")}
          </Text>
        ))}
      </View>
    ))}
  </ScrollView>
)

// Tarjeta de vidrio para un gráfico: título, leyenda, el gráfico y un interruptor para ver la misma información en tabla.
const ChartCard = ({ title, subtitle, legend, table, empty = false, emptyText, controls, children }: Props) => {
  const [showTable, setShowTable] = useState(false)

  return (
    <GlassCard padding={18}>
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {table && !empty && (
          <Pressable
            onPress={() => setShowTable((v) => !v)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={showTable ? "Ver gráfico" : "Ver tabla"}
            style={styles.toggle}
          >
            <Icon name={showTable ? "chart" : "table"} size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {controls && <View style={styles.controls}>{controls}</View>}

      {legend && !empty && !showTable && <Legend items={legend} />}

      <View style={styles.body}>
        {empty ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Icon name="chart" size={22} color={colors.textMuted} />
            </View>
            <Text style={styles.emptyText}>{emptyText ?? "Aún no hay datos para mostrar."}</Text>
          </View>
        ) : showTable && table ? (
          <DataTable {...table} />
        ) : (
          children
        )}
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  titles: { flex: 1 },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 3 },
  toggle: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  controls: { marginTop: 12 },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6, marginTop: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  keyBar: { width: 10, height: 10, borderRadius: 3 },
  keyLine: { width: 16, height: 3, borderRadius: 2 },
  legendText: { color: colors.textSecondary, fontSize: fontSize.xs },
  legendValue: { color: colors.text, fontSize: fontSize.xs, fontWeight: "700" },
  body: { marginTop: 14 },
  empty: { alignItems: "center", paddingVertical: 28, gap: 10 },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.glassFill },
  emptyText: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: "center", maxWidth: 260, lineHeight: 19 },
  table: { maxHeight: 300 },
  tr: { flexDirection: "row", paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline, gap: 8 },
  thead: { paddingTop: 0 },
  th: { flex: 1, color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "600" },
  td: { flex: 1, color: "rgba(255,255,255,0.85)", fontSize: fontSize.sm },
  right: { textAlign: "right" },
})

export default ChartCard
