import { Linking, StyleSheet, View } from "react-native"
import { symbolOf } from "../../Utils/Currencies"
import { formatDate, formatMoney } from "../../Utils/Format"
import { formatRate, rateText } from "../../Utils/Rates"
import { colors, fontSize, radius } from "../../theme"
import type { MoneyFieldState } from "../../types/api"
import Field from "../Field"
import Icon from "../Icon"
import Text from "../AppText"
import CurrencyPicker from "./CurrencyPicker"

type Props = {
  // Lo que devuelve useMoneyFieldState (moneda, tipo de cambio escrito, conversión estimada...)
  money: MoneyFieldState
  // La moneda no se puede cambiar (editando una suscripción: su monto está escrito en ella)
  locked?: boolean
  // "rate": el usuario puede escribir el tipo de cambio (gastos e ingresos, que se convierten al guardar).
  // "charge": cada cobro se convierte con el cambio del día (suscripciones y cuotas): solo se informa.
  mode?: "rate" | "charge"
  // En mode "charge", el equivalente se muestra "por cobro" o "por cuota"
  perCharge?: string
}

const Attribution = ({ money, prefix }: { money: MoneyFieldState; prefix: string }) => {
  const info = money.ratesInfo
  if (!info?.updatedAt) return null
  return (
    <Text style={styles.small}>
      {`${prefix} ${formatDate(info.updatedAt)}. `}
      <Text style={styles.link} onPress={() => Linking.openURL(info.attributionUrl)} accessibilityRole="link">
        {`Rates By ${info.attributionName}`}
      </Text>
    </Text>
  )
}

// Moneda de un monto y, si no es la principal, su tipo de cambio. Va debajo del campo del monto.
const CurrencyFields = ({ money, locked = false, mode = "rate", perCharge = "por cobro" }: Props) => {
  const loading = money.ratesStatus === "loading" || money.ratesStatus === "idle"
  const hasEquivalent = Number.isFinite(money.converted) && money.converted > 0

  return (
    <View style={styles.wrapper}>
      <CurrencyPicker value={money.currency} onChange={money.setCurrency} disabled={locked} hint={locked ? "No se puede cambiar" : undefined} />

      {money.foreign && (
        <View style={styles.box} accessibilityLiveRegion="polite">
          {mode === "rate" ? (
            <>
              <Field
                label={`Tipo de cambio · 1 ${symbolOf(money.currency)} =`}
                hint={money.auto ? "Opcional: sin escribir usamos el de hoy" : "Escríbelo tú"}
                icon="swap"
                keyboardType="decimal-pad"
                placeholder={money.auto ? formatRate(money.auto) : "0.0000"}
                value={money.rate}
                onChangeText={(text) => money.setRate(text.replace(/[^0-9.,]/g, ""))}
                error={money.rateInvalid ? "Escribe un tipo de cambio mayor a cero, por ejemplo 3.45" : undefined}
                trailing={<Text style={styles.suffix}>{symbolOf(money.main)}</Text>}
              />

              {!money.rateInvalid && !money.auto && !money.rate.trim() ? (
                <View style={styles.warn} accessibilityRole="alert">
                  <Icon name="alert" size={14} color={colors.amberSoft} />
                  <Text style={styles.warnText}>
                    {loading ? "Buscando el tipo de cambio de hoy..." : "No tenemos el tipo de cambio de hoy para esta moneda: escríbelo para poder guardar."}
                  </Text>
                </View>
              ) : hasEquivalent && !money.rateInvalid ? (
                <Text style={styles.equivalent}>
                  {"Equivale a "}
                  <Text style={styles.equivalentStrong}>{`≈ ${formatMoney(money.converted, money.main)}`}</Text>
                </Text>
              ) : null}

              <Text style={styles.small}>Tipo de cambio de referencia. Si tu banco usó otro, escríbelo.</Text>
              <Attribution money={money} prefix="Actualizado el" />
            </>
          ) : (
            <>
              {money.auto ? (
                <Text style={styles.equivalent}>
                  {"Cada cobro se convierte con el tipo de cambio del día. Hoy: "}
                  <Text style={styles.equivalentStrong}>{rateText(money.currency, money.main, money.auto)}</Text>
                  {hasEquivalent && (
                    <>
                      {" ("}
                      <Text style={styles.equivalentStrong}>{`≈ ${formatMoney(money.converted, money.main)}`}</Text>
                      {` ${perCharge})`}
                    </>
                  )}
                </Text>
              ) : loading ? (
                <Text style={styles.equivalent}>Buscando el tipo de cambio de hoy...</Text>
              ) : (
                <View style={styles.warn} accessibilityRole="alert">
                  <Icon name="alert" size={14} color={colors.amberSoft} />
                  <Text style={styles.warnText}>Hoy no tenemos el tipo de cambio de esta moneda, así que no se puede crear. Inténtalo más tarde.</Text>
                </View>
              )}
              {!!money.auto && <Attribution money={money} prefix="Actualizado el" />}
            </>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: { gap: 12 },
  box: {
    gap: 10,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassSoft,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  suffix: { color: colors.textSecondary, fontSize: fontSize.md, marginLeft: 8 },
  equivalent: { color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 19 },
  equivalentStrong: { color: colors.text, fontWeight: "700" },
  warn: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  warnText: { flex: 1, color: colors.amberSoft, fontSize: fontSize.xs, lineHeight: 17 },
  small: { color: colors.textFaint, fontSize: fontSize.xs, lineHeight: 17 },
  link: { color: colors.textSecondary, textDecorationLine: "underline" },
})

export default CurrencyFields
