import { useEffect, useState } from "react"
import { Linking, StyleSheet, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import Button from "../components/Button"
import CountryPicker from "../components/finance/CountryPicker"
import CurrencyPicker from "../components/finance/CurrencyPicker"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Screen from "../components/Screen"
import ScreenHeader from "../components/ScreenHeader"
import Text from "../components/AppText"
import useMainCurrency from "../Hooks/UseCurrency"
import useExchangeRates from "../Hooks/UseExchangeRates"
import useApi from "../Hooks/UseApi"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { notify } from "../Platform/notify"
import { currencyByCode, currencyLabel, FREQUENT_CURRENCIES, symbolOf } from "../Utils/Currencies"
import { currencyForCountry } from "../Utils/Countries"
import { formatDate, formatMoney } from "../Utils/Format"
import { formatRate } from "../Utils/Rates"
import { colors, fontSize, radius } from "../theme"
import type { MainCurrency, RatesInfo } from "../types/api"

type Props = NativeStackScreenProps<ProfileStackParamList, "Currency">

// Las monedas con las que se muestra el tipo de cambio de referencia
const REFERENCE: string[] = FREQUENT_CURRENCIES.slice(1, 9)

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

// Ajustes → Moneda: la moneda principal (en la que se ven todos tus montos) y los tipos de cambio de referencia.
const CurrencyScreen = ({ navigation }: Props) => {
  const { apiGetMainCurrency, apiSetMainCurrency } = useApi()
  const main: string = useMainCurrency()
  const rates = useExchangeRates()
  const ratesInfo = rates.data as RatesInfo | null
  const [state, setState] = useState({ loading: true, canChange: false, country: "" })
  const [form, setForm] = useState({ country: "", currency: main })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiGetMainCurrency()
      .then((data: MainCurrency) => {
        if (cancelled) return
        setState({ loading: false, canChange: data.canChange, country: data.country ?? "" })
        setForm({ country: data.country ?? "", currency: data.currency })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState((prev) => ({ ...prev, loading: false }))
        notify.error("No se pudo cargar tu moneda", { description: messageOf(error) })
      })
    return () => {
      cancelled = true
    }
  }, [apiGetMainCurrency])

  const current = currencyByCode(main)
  const changed = form.currency !== main || form.country.trim() !== state.country

  // Elegir un país sugiere su moneda (se puede cambiar después)
  const handleCountry = (country: string) =>
    setForm((prev) => ({ ...prev, country, currency: state.canChange ? (currencyForCountry(country) ?? prev.currency) : prev.currency }))

  const save = async () => {
    setSaving(true)
    try {
      await apiSetMainCurrency({ currency: form.currency, country: form.country || undefined })
      setState((prev) => ({ ...prev, country: form.country }))
      notify.success("Moneda actualizada", { description: currencyLabel(form.currency) })
    } catch (error) {
      notify.error("No se pudo guardar", { description: messageOf(error) })
    } finally {
      setSaving(false)
    }
  }

  const ratesFailed = rates.status === "failed" || (rates.status === "ready" && !ratesInfo?.updatedAt)

  return (
    <Screen>
      <ScreenHeader title="Moneda" backLabel="Ajustes" onBack={navigation.goBack} />
      <Text style={styles.intro}>
        Tu moneda principal es en la que ves tu saldo, tus gráficos y todo tu dinero. Cada gasto o ingreso puede registrarse en otra moneda y se convierte.
      </Text>

      <GlassCard padding={18}>
        <Text style={styles.sectionTitle}>Moneda principal</Text>

        <View style={styles.current}>
          <View style={styles.symbolBox}>
            <Text style={styles.symbol}>{symbolOf(main)}</Text>
          </View>
          <View style={styles.currentText}>
            <Text style={styles.currentName}>{current?.name ?? main}</Text>
            <Text style={styles.currentNote}>{`${main} · así se verán tus montos: ${formatMoney(1234.5)}`}</Text>
          </View>
        </View>

        <View style={styles.form}>
          <CountryPicker value={form.country} onChange={handleCountry} disabled={state.loading || saving} allowEmpty />
          <CurrencyPicker
            label="Moneda principal"
            hint={state.canChange ? undefined : "No se puede cambiar"}
            value={form.currency}
            onChange={(currency) => setForm((prev) => ({ ...prev, currency }))}
            disabled={state.loading || saving || !state.canChange}
          />

          {!state.loading && (
            <View style={styles.note}>
              <Icon name={state.canChange ? "alert" : "lock"} size={18} color={state.canChange ? colors.amberSoft : colors.textMuted} />
              <Text style={styles.noteText}>
                {state.canChange
                  ? "Puedes cambiarla ahora porque aún no registras nada. Cuando guardes tu primer movimiento, esta moneda ya no se podrá cambiar."
                  : "Ya tienes movimientos registrados, así que la moneda principal no se puede cambiar: todos tus montos están guardados en ella. Si necesitas otra, crea una cuenta nueva. Lo que sí puedes es registrar cada gasto o ingreso en la moneda que quieras."}
              </Text>
            </View>
          )}

          <Button title={saving ? "Guardando..." : "Guardar"} onPress={save} disabled={saving || state.loading || !changed} />
        </View>
      </GlassCard>

      <GlassCard padding={18}>
        <Text style={styles.sectionTitle}>Tipos de cambio</Text>
        <Text style={styles.sectionText}>
          {`Referencia de hoy frente a tu moneda principal (${main}). Al registrar un gasto o ingreso en otra moneda puedes usar este tipo de cambio o escribir el de tu banco.`}
        </Text>

        {ratesFailed ? (
          <Text style={styles.sectionText}>Hoy no tenemos los tipos de cambio. Puedes seguir registrando en otras monedas escribiendo el tipo de cambio tú mismo.</Text>
        ) : (
          <View style={styles.rates}>
            {REFERENCE.filter((code) => code !== main).map((code) => {
              const rate: number | null = rates.rateFor(code, main)
              return (
                <View key={code} style={styles.rateRow}>
                  <Text style={styles.rateFrom}>{`1 ${symbolOf(code)}`}</Text>
                  <Text style={styles.rateValue}>{rate ? `${symbolOf(main)} ${formatRate(rate)}` : "—"}</Text>
                </View>
              )
            })}
            {!!ratesInfo?.updatedAt && (
              <Text style={styles.small}>
                {`Actualizado el ${formatDate(ratesInfo.updatedAt)}. Son tipos de cambio de referencia, no los de tu banco. `}
                <Text style={styles.link} onPress={() => Linking.openURL(ratesInfo.attributionUrl)} accessibilityRole="link">
                  {`Rates By ${ratesInfo.attributionName}`}
                </Text>
              </Text>
            )}
          </View>
        )}
      </GlassCard>
    </Screen>
  )
}

const styles = StyleSheet.create({
  intro: { color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 20, marginBottom: 4 },
  sectionTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  sectionText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4, lineHeight: 19 },
  current: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 14,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    padding: 12,
  },
  symbolBox: { minWidth: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)", paddingHorizontal: 8 },
  symbol: { color: colors.violetSoft, fontSize: fontSize.lg, fontWeight: "800" },
  currentText: { flex: 1 },
  currentName: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  currentNote: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2 },
  form: { marginTop: 16, gap: 14 },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noteText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 19 },
  rates: { marginTop: 14, gap: 8 },
  rateRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rateFrom: { color: colors.textSecondary, fontSize: fontSize.sm },
  rateValue: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
  small: { color: colors.textFaint, fontSize: fontSize.xs, lineHeight: 17, marginTop: 4 },
  link: { color: colors.textSecondary, textDecorationLine: "underline" },
})

export default CurrencyScreen
