import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { formatDate, formatMoney } from "../../Utils/Format"
import {
  MOVEMENT_STATUS,
  buildImportRequest,
  canSelect,
  initialSelection,
  missingCategories,
  originalAmountText,
  selectionSummary,
} from "../../Utils/Import"
import { colors, fontSize, radius } from "../../theme"
import type { Category } from "../../types/api"
import type { StatementPreview } from "../../types/import"
import Button from "../Button"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Switch from "../Switch"
import Text from "../AppText"

const TONES: Record<string, { color: string; border: string; fill: string }> = {
  success: { color: "#a7f3d0", border: "rgba(110,231,183,0.3)", fill: "rgba(16,185,129,0.15)" },
  warning: { color: "#fde68a", border: "rgba(252,211,77,0.3)", fill: "rgba(250,178,25,0.15)" },
  muted: { color: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.1)", fill: "rgba(255,255,255,0.05)" },
}

type Props = {
  preview: StatementPreview
  categories: Category[]
  importing: boolean
  // Debe devolver una promesa (y lanzar si falla, quien llama ya mostró el motivo)
  onImport: (request: unknown) => Promise<void>
  onCancel: () => void
}

// Qué categoría se está eligiendo: la de un gasto (índice) o la de todos
type Choosing = { target: "all" } | { target: "row"; index: number } | null

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.stat}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
)

// Segundo paso: lo que se leyó del PDF, para revisar antes de guardar.
const StatementReview = ({ preview, categories, importing, onImport, onCancel }: Props) => {
  const { movements } = preview
  const [selected, setSelected] = useState<boolean[]>(() => initialSelection(movements))
  const [categoryIds, setCategoryIds] = useState<string[]>(() => movements.map(() => ""))
  const [adjustBalance, setAdjustBalance] = useState(false)
  const [choosing, setChoosing] = useState<Choosing>(null)

  const summary = selectionSummary(movements, selected)
  const missing: number = missingCategories(movements, selected, categoryIds)
  const importedCount = movements.filter((m) => m.status === "imported").length
  const possibleCount = movements.filter((m) => m.status === "possible").length
  const debitCount = movements.filter((m) => m.isDebit).length
  const canImport = summary.count > 0 && missing === 0 && !importing

  const toggle = (index: number) => setSelected((prev) => prev.map((value, i) => (i === index ? !value : value)))

  const choose = (categoryId: string) => {
    if (!choosing) return
    setCategoryIds((prev) => prev.map((value, i) => (choosing.target === "all" ? (movements[i].isDebit ? categoryId : value) : i === choosing.index ? categoryId : value)))
    setChoosing(null)
  }

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name

  return (
    <>
      <GlassCard padding={18}>
        <Text style={styles.eyebrow}>Estado de cuenta leído</Text>
        <Text style={styles.title}>
          {`${preview.bank} · ${preview.accountType.toLowerCase()} `}
          <Text style={styles.faint}>{`terminada en ${preview.accountSuffix}`}</Text>
        </Text>
        <Text style={styles.sub}>{`Del ${formatDate(preview.periodStart)} al ${formatDate(preview.periodEnd)}`}</Text>

        <View style={styles.stats}>
          <Stat label="Saldo anterior" value={formatMoney(preview.openingBalance)} />
          <Stat label="Saldo final" value={formatMoney(preview.closingBalance)} />
        </View>

        {preview.totalsOk ? (
          <View style={styles.ok}>
            <Icon name="check" size={18} color={colors.emeraldSoft} />
            <Text style={styles.okText}>{`Los ${movements.length} movimientos cuadran con el saldo del banco.`}</Text>
          </View>
        ) : (
          <View style={styles.warn} accessibilityRole="alert">
            <View style={styles.row}>
              <Icon name="alert" size={18} color={colors.amberSoft} />
              <Text style={styles.warnTitle}>Revisa con cuidado: algo no cuadra con el saldo del banco</Text>
            </View>
            {preview.warnings.map((warning) => (
              <Text key={warning} style={styles.warnText}>{`• ${warning}`}</Text>
            ))}
          </View>
        )}

        {(importedCount > 0 || possibleCount > 0) && (
          <Text style={styles.note}>
            {importedCount > 0 ? `${importedCount} ya estaban importados y se omiten. ` : ""}
            {possibleCount > 0 ? `${possibleCount} podrían ser gastos o ingresos que ya registraste a mano (mismo día y monto): revísalos, vienen sin marcar.` : ""}
          </Text>
        )}
      </GlassCard>

      <GlassCard padding={18}>
        <Text style={styles.cardTitle}>Elige qué importar</Text>
        <Text style={styles.sub}>{`Los gastos son los cargos y los ingresos los abonos, incluidos Yape y Plin. Todo se guarda con el banco ${preview.bank}.`}</Text>

        <View style={styles.bulk}>
          <Button title="Marcar todos" variant="ghost" compact onPress={() => setSelected(movements.map((m) => canSelect(m)))} style={styles.bulkButton} />
          <Button title="Quitar todos" variant="ghost" compact onPress={() => setSelected(movements.map(() => false))} style={styles.bulkButton} />
        </View>

        {debitCount > 0 && (
          <Button
            title="Categoría para todos los gastos"
            icon="tag"
            variant="ghost"
            compact
            onPress={() => setChoosing({ target: "all" })}
            style={styles.allCategory}
          />
        )}

        <View style={styles.list}>
          {movements.map((m, i) => {
            const status = MOVEMENT_STATUS[m.status as keyof typeof MOVEMENT_STATUS]
            const tone = TONES[status.tone]
            const original: string | null = originalAmountText(m)
            const checked = !!selected[i] && canSelect(m)

            return (
              <View key={i} style={[styles.item, m.status === "imported" && styles.dim]}>
                <Pressable
                  onPress={() => toggle(i)}
                  disabled={!canSelect(m) || importing}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked, disabled: !canSelect(m) }}
                  accessibilityLabel={`Importar: ${m.description}`}
                  style={styles.itemMain}
                >
                  <View style={[styles.box, checked && styles.boxChecked]}>{checked && <Text style={styles.tick}>✓</Text>}</View>
                  <View style={styles.itemBody}>
                    <View style={styles.top}>
                      <Text style={styles.description} numberOfLines={2}>
                        {m.description}
                      </Text>
                      <Text style={[styles.amount, m.isDebit ? styles.debit : styles.credit]}>{`${m.isDebit ? "−" : "+"} ${formatMoney(m.amount)}`}</Text>
                    </View>
                    <View style={styles.meta}>
                      <Text style={styles.metaText}>{`${formatDate(m.operationDate)} · ${m.isDebit ? "Gasto" : "Ingreso"}`}</Text>
                      <View style={[styles.pill, { borderColor: tone.border, backgroundColor: tone.fill }]}>
                        <Text style={[styles.pillText, { color: tone.color }]}>{status.label}</Text>
                      </View>
                    </View>
                    {!!original && <Text style={styles.original}>{original}</Text>}
                    {!m.balanceOk && <Text style={styles.bad}>No cuadra con el saldo del banco</Text>}
                  </View>
                </Pressable>

                {m.isDebit && canSelect(m) && (
                  <Pressable
                    onPress={() => setChoosing({ target: "row", index: i })}
                    disabled={!selected[i] || importing}
                    accessibilityRole="button"
                    accessibilityLabel={`Categoría de: ${m.description}`}
                    style={[styles.category, selected[i] && !categoryIds[i] && styles.categoryMissing, !selected[i] && styles.dim]}
                  >
                    <Icon name="tag" size={12} color={colors.textSecondary} />
                    <Text style={styles.categoryText}>{categoryName(categoryIds[i]) ?? "Elige una categoría"}</Text>
                  </Pressable>
                )}
              </View>
            )
          })}
        </View>
      </GlassCard>

      <GlassCard padding={18}>
        <Text style={styles.summary} accessibilityLiveRegion="polite">
          {summary.count === 0
            ? "No hay movimientos marcados."
            : `Vas a importar ${summary.expenses.count} ${summary.expenses.count === 1 ? "gasto" : "gastos"} (${formatMoney(summary.expenses.total)}) y ${summary.incomes.count} ${summary.incomes.count === 1 ? "ingreso" : "ingresos"} (${formatMoney(summary.incomes.total)}).`}
        </Text>
        <Text style={styles.note}>Se guardan como historial: aparecen en tus gráficos y en el calendario con su fecha real, pero no mueven tu saldo.</Text>

        <View style={styles.switch}>
          <Switch
            checked={adjustBalance}
            onChange={setAdjustBalance}
            label={`Dejar mi saldo disponible en ${formatMoney(preview.closingBalance)}`}
            description="Es el saldo que tenías en el banco al cierre. Úsalo con el estado de cuenta más reciente; tu ahorro no cambia."
          />
        </View>

        {missing > 0 && (
          <View style={styles.missing}>
            <Icon name="alert" size={16} color={colors.amberSoft} />
            <Text style={styles.missingText}>{missing === 1 ? "Elige una categoría para el gasto que falta." : `Elige una categoría para los ${missing} gastos que faltan.`}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button title="Elegir otro PDF" variant="ghost" onPress={onCancel} disabled={importing} style={styles.action} />
          <Button
            title={importing ? "Importando..." : `Importar ${summary.count}`}
            onPress={() => onImport(buildImportRequest(preview, selected, categoryIds, adjustBalance)).catch(() => undefined)}
            disabled={!canImport}
            style={styles.action}
          />
        </View>
      </GlassCard>

      <Sheet
        open={choosing != null}
        onClose={() => setChoosing(null)}
        title={choosing?.target === "all" ? "Categoría para todos los gastos" : "Categoría del gasto"}
        description="Después puedes cambiar la de cada gasto en la lista"
      >
        <View style={styles.chips}>
          {categories.map((category) => (
            <Pressable key={category.id} onPress={() => choose(category.id)} accessibilityRole="button" style={styles.chip}>
              <Text style={styles.chipText}>{category.name}</Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.xs },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700", marginTop: 2 },
  faint: { color: colors.textMuted, fontWeight: "500" },
  sub: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4, lineHeight: 19 },
  stats: { flexDirection: "row", gap: 24, marginTop: 14 },
  stat: { gap: 2 },
  statLabel: { color: colors.textFaint, fontSize: fontSize.xs },
  statValue: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  ok: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(110,231,183,0.25)",
    backgroundColor: "rgba(16,185,129,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  okText: { flex: 1, color: colors.emeraldSoft, fontSize: fontSize.sm },
  warn: {
    gap: 6,
    marginTop: 14,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(252,211,77,0.3)",
    backgroundColor: "rgba(250,178,25,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  warnTitle: { flex: 1, color: colors.amberSoft, fontSize: fontSize.sm, fontWeight: "700" },
  warnText: { color: colors.amberSoft, fontSize: fontSize.sm, lineHeight: 19 },
  note: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 10, lineHeight: 17 },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  bulk: { flexDirection: "row", gap: 10, marginTop: 14 },
  bulkButton: { flex: 1 },
  allCategory: { marginTop: 10 },
  list: { marginTop: 8 },
  item: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  dim: { opacity: 0.5 },
  itemMain: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center", marginTop: 1 },
  boxChecked: { backgroundColor: colors.violet, borderColor: colors.violet },
  tick: { color: colors.text, fontSize: 15, fontWeight: "800", lineHeight: 18 },
  itemBody: { flex: 1, gap: 4 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  description: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600", lineHeight: 20 },
  amount: { fontSize: fontSize.md, fontWeight: "700" },
  debit: { color: colors.roseSoft },
  credit: { color: colors.emeraldSoft },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4 },
  metaText: { color: colors.textMuted, fontSize: fontSize.xs },
  pill: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 2 },
  pillText: { fontSize: fontSize.xs, fontWeight: "600" },
  original: { color: colors.amberSoft, fontSize: fontSize.xs },
  bad: { color: colors.roseSoft, fontSize: fontSize.xs },
  category: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    marginLeft: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  categoryMissing: { borderColor: "rgba(252,211,77,0.6)" },
  categoryText: { color: colors.textSecondary, fontSize: fontSize.xs, fontWeight: "600" },
  summary: { color: colors.text, fontSize: fontSize.md, lineHeight: 22 },
  switch: { marginTop: 14 },
  missing: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
  missingText: { flex: 1, color: colors.amberSoft, fontSize: fontSize.sm },
  actions: { flexDirection: "row", gap: 12, marginTop: 16 },
  action: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", backgroundColor: "rgba(255,255,255,0.06)", paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
})

export default StatementReview
