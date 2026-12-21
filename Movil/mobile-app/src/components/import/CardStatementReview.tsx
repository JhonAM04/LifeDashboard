import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"
import { formatDate, formatMoney } from "../../Utils/Format"
import {
  buildCardImportRequest,
  canSelectInstallment,
  canSelectMovement,
  cardSelectionSummary,
  formatUsedLine,
  initialInstallmentSelection,
  initialMovementSelection,
  missingInstallmentCategories,
  missingMovementCategories,
} from "../../Utils/CardImport"
import { colors, fontSize, radius } from "../../theme"
import type { Bank, Category, CreditCard } from "../../types/api"
import type { CardStatementPreview } from "../../types/card-import"
import type { CreditCardValues } from "../finance/CreditCardSheet"
import Button from "../Button"
import CreditCardPicker from "../finance/CreditCardPicker"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Text from "../AppText"

type Props = {
  preview: CardStatementPreview
  categories: Category[]
  creditCards: CreditCard[]
  banks: Bank[]
  importing: boolean
  onCreateCreditCard: (values: CreditCardValues) => Promise<CreditCard>
  onCreateBank: (name: string) => Promise<Bank>
  // Debe devolver una promesa (y lanzar si falla, quien llama ya mostró el motivo)
  onImport: (request: unknown) => Promise<void>
  onCancel: () => void
}

// Qué categoría se está eligiendo
type Choosing = { target: "all" } | { target: "movement"; index: number } | { target: "installment"; index: number } | null

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.stat}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
)

// Segundo paso: lo que se leyó del estado de cuenta de la tarjeta, para elegir la tarjeta y revisar antes de guardar.
const CardStatementReview = ({ preview, categories, creditCards, banks, importing, onCreateCreditCard, onCreateBank, onImport, onCancel }: Props) => {
  const { movements, installmentMovements } = preview
  const [cardId, setCardId] = useState("")
  const [selectedMovements, setSelectedMovements] = useState<boolean[]>(() => initialMovementSelection(movements))
  const [movementCategoryIds, setMovementCategoryIds] = useState<string[]>(() => movements.map(() => ""))
  const [selectedInstallments, setSelectedInstallments] = useState<boolean[]>(() => initialInstallmentSelection(installmentMovements))
  const [installmentCategoryIds, setInstallmentCategoryIds] = useState<string[]>(() => installmentMovements.map(() => ""))
  const [choosing, setChoosing] = useState<Choosing>(null)

  const charges = movements.filter((m) => m.isCharge)
  const payments = movements.filter((m) => !m.isCharge)
  const summary = cardSelectionSummary(movements, selectedMovements, installmentMovements, selectedInstallments)
  const missing = missingMovementCategories(movements, selectedMovements, movementCategoryIds) + missingInstallmentCategories(installmentMovements, selectedInstallments, installmentCategoryIds)
  const importedCount = movements.filter((m) => m.status === "imported").length + installmentMovements.filter((i) => i.status === "imported").length
  const canImport = summary.count > 0 && missing === 0 && cardId !== "" && !importing

  const toggleMovement = (index: number) => setSelectedMovements((prev) => prev.map((v, i) => (i === index ? !v : v)))
  const toggleInstallment = (index: number) => setSelectedInstallments((prev) => prev.map((v, i) => (i === index ? !v : v)))

  const choose = (categoryId: string) => {
    if (!choosing) return
    if (choosing.target === "all") {
      setMovementCategoryIds((prev) => prev.map(() => categoryId))
    } else if (choosing.target === "movement") {
      setMovementCategoryIds((prev) => prev.map((v, i) => (i === choosing.index ? categoryId : v)))
    } else {
      setInstallmentCategoryIds((prev) => prev.map((v, i) => (i === choosing.index ? categoryId : v)))
    }
    setChoosing(null)
  }

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name

  return (
    <>
      <GlassCard padding={18}>
        <Text style={styles.eyebrow}>Estado de cuenta de tarjeta leído</Text>
        <Text style={styles.title}>
          {`${preview.bank} `}
          <Text style={styles.faint}>{`terminada en ${preview.cardSuffix}`}</Text>
        </Text>
        <Text style={styles.sub}>{`Del ${formatDate(preview.periodStart)} al ${formatDate(preview.periodEnd)}`}</Text>

        <View style={styles.stats}>
          <Stat label="Línea de crédito" value={formatMoney(preview.creditLine)} />
          <Stat label="Línea utilizada" value={formatUsedLine(preview)} />
        </View>

        {preview.warnings.length > 0 && (
          <View style={styles.warn} accessibilityRole="alert">
            <View style={styles.row}>
              <Icon name="alert" size={18} color={colors.amberSoft} />
              <Text style={styles.warnTitle}>Antes de importar</Text>
            </View>
            {preview.warnings.map((warning) => (
              <Text key={warning} style={styles.warnText}>{`• ${warning}`}</Text>
            ))}
          </View>
        )}

        {importedCount > 0 && <Text style={styles.note}>{`${importedCount} ya estaban importados y se omiten.`}</Text>}
      </GlassCard>

      <GlassCard padding={18}>
        <Text style={styles.cardTitle}>¿A qué tarjeta pertenecen estos movimientos?</Text>
        <Text style={styles.sub}>Elige una tarjeta que ya tengas, o crea una nueva con los datos de este estado de cuenta.</Text>
        <View style={styles.pickerWrap}>
          <CreditCardPicker creditCards={creditCards} banks={banks} value={cardId} onChange={setCardId} onCreate={onCreateCreditCard} onCreateBank={onCreateBank} />
        </View>
      </GlassCard>

      <GlassCard padding={18}>
        <Text style={styles.cardTitle}>Compras y comisiones del período</Text>
        <Text style={styles.sub}>Se guardan como gastos de la tarjeta que elijas arriba.</Text>

        {charges.length > 0 && (
          <>
            <View style={styles.bulk}>
              <Button title="Marcar todos" variant="ghost" compact onPress={() => setSelectedMovements(movements.map((m) => canSelectMovement(m)))} style={styles.bulkButton} />
              <Button title="Quitar todos" variant="ghost" compact onPress={() => setSelectedMovements(movements.map(() => false))} style={styles.bulkButton} />
            </View>
            <Button title="Categoría para todos" icon="tag" variant="ghost" compact onPress={() => setChoosing({ target: "all" })} style={styles.allCategory} />
          </>
        )}

        <View style={styles.list}>
          {movements.map((m, i) => {
            const selectable = canSelectMovement(m)
            const isPayment = !m.isCharge
            const checked = !!selectedMovements[i] && selectable

            return (
              <View key={i} style={[styles.item, !selectable && styles.dim]}>
                {isPayment ? (
                  <View style={styles.itemMain}>
                    <View style={styles.paymentIcon}>
                      <Icon name="check" size={16} color={colors.emeraldSoft} />
                    </View>
                    <View style={styles.itemBody}>
                      <View style={styles.top}>
                        <Text style={styles.description} numberOfLines={2}>
                          {m.description}
                        </Text>
                        <Text style={[styles.amount, styles.credit]}>{`− ${formatMoney(m.amount)}`}</Text>
                      </View>
                      <Text style={styles.metaText}>{`${formatDate(m.date)} · Pago realizado`}</Text>
                    </View>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => toggleMovement(i)}
                    disabled={!selectable || importing}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked, disabled: !selectable }}
                    accessibilityLabel={`Importar: ${m.description}`}
                    style={styles.itemMain}
                  >
                    <View style={[styles.box, checked && styles.boxChecked]}>{checked && <Text style={styles.tick}>✓</Text>}</View>
                    <View style={styles.itemBody}>
                      <View style={styles.top}>
                        <Text style={styles.description} numberOfLines={2}>
                          {m.description}
                        </Text>
                        <Text style={[styles.amount, styles.debit]}>{`+ ${formatMoney(m.amount)}`}</Text>
                      </View>
                      <Text style={styles.metaText}>{`${formatDate(m.date)} · ${m.status === "imported" ? "Ya importado" : "Gasto"}`}</Text>
                    </View>
                  </Pressable>
                )}

                {!isPayment && selectable && (
                  <Pressable
                    onPress={() => setChoosing({ target: "movement", index: i })}
                    disabled={!selectedMovements[i] || importing}
                    accessibilityRole="button"
                    accessibilityLabel={`Categoría de: ${m.description}`}
                    style={[styles.category, selectedMovements[i] && !movementCategoryIds[i] && styles.categoryMissing, !selectedMovements[i] && styles.dim]}
                  >
                    <Icon name="tag" size={12} color={colors.textSecondary} />
                    <Text style={styles.categoryText}>{categoryName(movementCategoryIds[i]) ?? "Elige una categoría"}</Text>
                  </Pressable>
                )}
              </View>
            )
          })}
        </View>

        {payments.length > 0 && (
          <Text style={styles.note}>{`Los pagos realizados son solo informativos: la deuda de tu tarjeta queda en ${formatMoney(preview.usedLine)}, el monto que indica el banco.`}</Text>
        )}
      </GlassCard>

      {installmentMovements.length > 0 && (
        <GlassCard padding={18}>
          <Text style={styles.cardTitle}>Compras a cuotas de este período</Text>
          <Text style={styles.sub}>Cada una crea un plan de cuotas con esta cuota ya registrada; las siguientes se irán cobrando los meses que vienen.</Text>

          <View style={styles.list}>
            {installmentMovements.map((it, i) => {
              const selectable = canSelectInstallment(it)
              const checked = !!selectedInstallments[i] && selectable

              return (
                <View key={i} style={[styles.item, !selectable && styles.dim]}>
                  <Pressable
                    onPress={() => toggleInstallment(i)}
                    disabled={!selectable || importing}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked, disabled: !selectable }}
                    accessibilityLabel={`Importar: ${it.description}`}
                    style={styles.itemMain}
                  >
                    <View style={[styles.box, checked && styles.boxChecked]}>{checked && <Text style={styles.tick}>✓</Text>}</View>
                    <View style={styles.itemBody}>
                      <View style={styles.top}>
                        <Text style={styles.description} numberOfLines={2}>
                          {it.description}
                        </Text>
                        <Text style={[styles.amount, styles.debit]}>{formatMoney(it.paymentAmount)}</Text>
                      </View>
                      <Text style={styles.metaText}>
                        {`${formatDate(it.purchaseDate)} · Cuota ${it.currentInstallment}/${it.totalInstallments} · Precio ${formatMoney(it.price)}`}
                      </Text>
                      <Text style={styles.metaText}>{it.status === "imported" ? "Ya importado" : "Cuotas"}</Text>
                    </View>
                  </Pressable>

                  {selectable && (
                    <Pressable
                      onPress={() => setChoosing({ target: "installment", index: i })}
                      disabled={!selectedInstallments[i] || importing}
                      accessibilityRole="button"
                      accessibilityLabel={`Categoría de: ${it.description}`}
                      style={[styles.category, selectedInstallments[i] && !installmentCategoryIds[i] && styles.categoryMissing, !selectedInstallments[i] && styles.dim]}
                    >
                      <Icon name="tag" size={12} color={colors.textSecondary} />
                      <Text style={styles.categoryText}>{categoryName(installmentCategoryIds[i]) ?? "Elige una categoría"}</Text>
                    </Pressable>
                  )}
                </View>
              )
            })}
          </View>
        </GlassCard>
      )}

      <GlassCard padding={18}>
        <Text style={styles.summary} accessibilityLiveRegion="polite">
          {summary.count === 0 ? "No hay movimientos marcados." : `Vas a importar ${summary.count} ${summary.count === 1 ? "movimiento" : "movimientos"} (${formatMoney(summary.total)}).`}
        </Text>
        <Text style={styles.note}>{`Se guardan como historial con su fecha real; la deuda de la tarjeta queda en ${formatMoney(preview.usedLine)}, el monto que indica el banco.`}</Text>

        {cardId === "" && (
          <View style={styles.missing}>
            <Icon name="alert" size={16} color={colors.amberSoft} />
            <Text style={styles.missingText}>Elige o crea la tarjeta a la que pertenecen estos movimientos.</Text>
          </View>
        )}
        {missing > 0 && (
          <View style={styles.missing}>
            <Icon name="alert" size={16} color={colors.amberSoft} />
            <Text style={styles.missingText}>{missing === 1 ? "Elige una categoría para el movimiento que falta." : `Elige una categoría para los ${missing} movimientos que faltan.`}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button title="Elegir otro PDF" variant="ghost" onPress={onCancel} disabled={importing} style={styles.action} />
          <Button
            title={importing ? "Importando..." : `Importar ${summary.count}`}
            onPress={() =>
              onImport(buildCardImportRequest(preview, cardId, selectedMovements, movementCategoryIds, selectedInstallments, installmentCategoryIds)).catch(() => undefined)
            }
            disabled={!canImport}
            style={styles.action}
          />
        </View>
      </GlassCard>

      <Sheet
        open={choosing != null}
        onClose={() => setChoosing(null)}
        title={choosing?.target === "all" ? "Categoría para todos" : "Categoría del movimiento"}
        description="Después puedes cambiar la de cada uno en la lista"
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
  pickerWrap: { marginTop: 14 },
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
  paymentIcon: { width: 24, height: 24, alignItems: "center", justifyContent: "center", marginTop: 1 },
  itemBody: { flex: 1, gap: 4 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  description: { flex: 1, color: colors.text, fontSize: fontSize.md, fontWeight: "600", lineHeight: 20 },
  amount: { fontSize: fontSize.md, fontWeight: "700" },
  debit: { color: colors.roseSoft },
  credit: { color: colors.emeraldSoft },
  metaText: { color: colors.textMuted, fontSize: fontSize.xs },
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
  missing: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
  missingText: { flex: 1, color: colors.amberSoft, fontSize: fontSize.sm },
  actions: { flexDirection: "row", gap: 12, marginTop: 16 },
  action: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", backgroundColor: "rgba(255,255,255,0.06)", paddingHorizontal: 16, paddingVertical: 10 },
  chipText: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: "600" },
})

export default CardStatementReview
