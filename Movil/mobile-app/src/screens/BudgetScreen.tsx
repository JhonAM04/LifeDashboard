import { useEffect, useMemo, useRef, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"
import { useIsFocused } from "@react-navigation/native"
import Button from "../components/Button"
import ResultCard, { VerdictStrip } from "../components/budget/ResultCard"
import ScenarioCard from "../components/budget/ScenarioCard"
import StartCard from "../components/budget/StartCard"
import GlassCard from "../components/GlassCard"
import Icon, { IconName } from "../components/Icon"
import Screen from "../components/Screen"
import Skeleton from "../components/Skeleton"
import Text from "../components/AppText"
import useBudgetState from "../state/useBudgetState"
import { monthChoices, SCENARIO_ORDER, SCENARIO_TYPES } from "../Utils/Budget"
import { colors, fontSize } from "../theme"
import type { BudgetMonthChoice, BudgetScenarioType } from "../types/api"

// Calculadora "¿Me alcanza?": prueba una compra o un gasto con tus datos reales sin tocarlos. El resultado queda fijo arriba.
const BudgetScreen = () => {
  const budget = useBudgetState()
  const [focusId, setFocusId] = useState<string | null>(null)
  const { projection, verdict, reload } = budget

  // Las pestañas visitadas siguen montadas: al volver a esta, se piden otra vez los datos por si cambió algo en Finanzas.
  const focused = useIsFocused()
  const visited = useRef(false)
  useEffect(() => {
    if (!focused) return
    if (!visited.current) {
      visited.current = true
      return
    }
    reload()
  }, [focused, reload])

  const choices = useMemo(() => (monthChoices(budget.today) as BudgetMonthChoice[]), [budget.today])

  const pinned = projection && verdict ? <VerdictStrip verdict={verdict} projection={projection} /> : undefined

  return (
    <Screen pinned={pinned} refreshControl={<RefreshControl refreshing={budget.refreshing} onRefresh={reload} tintColor={colors.text} />}>
      <View>
        <Text style={styles.eyebrow}>Prueba una compra o un gasto antes de hacerlo</Text>
        <Text style={styles.title}>¿Me alcanza?</Text>
      </View>

      {!!budget.error && (
        <View style={styles.error} accessibilityRole="alert">
          <Text style={styles.errorText}>{`No se pudo cargar tu cuenta. ${budget.error}`}</Text>
          <Button title={budget.refreshing ? "Reintentando..." : "Reintentar"} variant="ghost" compact disabled={budget.refreshing} onPress={reload} />
        </View>
      )}

      {budget.loading && [330, 200, 300].map((height, i) => <Skeleton key={i} height={height} />)}

      {projection && verdict && (
        <>
          <StartCard budget={budget} projection={projection} />

          <GlassCard padding={18}>
            <Text style={styles.cardTitle}>Escenarios</Text>
            <Text style={styles.cardNote}>Inventa lo que quieras probar. Enciende o apaga cada uno para comparar; nada se guarda en tus datos reales.</Text>

            <View style={styles.adds}>
              {(SCENARIO_ORDER as BudgetScenarioType[]).map((type) => {
                const meta = SCENARIO_TYPES[type] as { label: string; icon: IconName }
                return (
                  <Pressable
                    key={type}
                    onPress={() => setFocusId(budget.addScenario(type))}
                    accessibilityRole="button"
                    accessibilityLabel={`Agregar: ${meta.label}`}
                    style={({ pressed }) => [styles.add, pressed && styles.pressed]}
                  >
                    <Icon name="plus" size={16} color={colors.text} />
                    <Text style={styles.addText} numberOfLines={1}>
                      {meta.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>

            {budget.scenarios.length === 0 ? (
              <Text style={styles.empty}>Aún no probaste nada. Agrega un gasto, un ingreso o una compra a cuotas y mira si te alcanza.</Text>
            ) : (
              <View style={styles.list}>
                {budget.scenarios.map((scenario) => {
                  const item = projection.scenarios.find((s) => s.id === scenario.id)
                  if (!item) return null
                  return (
                    <ScenarioCard
                      key={scenario.id}
                      scenario={scenario}
                      item={item}
                      notes={budget.notesFor(item)}
                      choices={choices}
                      horizon={budget.horizon}
                      autoFocus={scenario.id === focusId}
                      onChange={(changes) => budget.updateScenario(scenario.id, changes)}
                      onRemove={() => budget.removeScenario(scenario.id)}
                    />
                  )
                })}
              </View>
            )}
          </GlassCard>

          <ResultCard budget={budget} projection={projection} verdict={verdict} />
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  error: { gap: 10, borderRadius: 16, borderWidth: 1, borderColor: "rgba(253,164,175,0.3)", backgroundColor: "rgba(244,63,94,0.15)", padding: 14 },
  errorText: { color: colors.roseSoft, fontSize: fontSize.sm },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  cardNote: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 3, lineHeight: 19 },
  adds: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  add: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  addText: { color: "rgba(255,255,255,0.9)", fontSize: fontSize.sm, fontWeight: "600", flexShrink: 1 },
  pressed: { opacity: 0.8 },
  empty: { color: colors.textMuted, fontSize: fontSize.sm, textAlign: "center", marginTop: 16, paddingVertical: 18, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.15)", lineHeight: 19 },
  list: { gap: 12, marginTop: 16 },
})

export default BudgetScreen
