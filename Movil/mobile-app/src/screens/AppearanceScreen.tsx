import { ReactNode, useEffect } from "react"
import { Pressable, StyleSheet, Text as NativeText, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import { ensureFont, fontFamilyName, isFontLoaded, useFontsVersion } from "../appearance/fonts"
import BackgroundThumb from "../components/background/BackgroundThumb"
import Button from "../components/Button"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Screen from "../components/Screen"
import ScreenHeader from "../components/ScreenHeader"
import Switch from "../components/Switch"
import Text from "../components/AppText"
import { useAppearanceSettings } from "../Hooks/UseAppearance"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { notify } from "../Platform/notify"
import { colors, fontSize } from "../theme"
import { BACKGROUNDS, FONTS, TEXT_COLORS, TEXT_SIZES } from "../Utils/Appearance"

type Props = NativeStackScreenProps<ProfileStackParamList, "Appearance">

const Section = ({ title, text, children }: { title: string; text?: string; children: ReactNode }) => (
  <GlassCard padding={18}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {!!text && <Text style={styles.sectionText}>{text}</Text>}
    <View style={styles.sectionBody}>{children}</View>
  </GlassCard>
)

// Una opción elegible: un recuadro que se resalta cuando es la elegida
const Choice = ({ selected, onPress, label, style, children }: { selected: boolean; onPress: () => void; label: string; style?: object; children: ReactNode }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    accessibilityLabel={label}
    style={[styles.choice, selected && styles.choiceSelected, style]}
  >
    {children}
  </Pressable>
)

const BackgroundGroup = ({ title, kind, selectedId, onSelect }: { title: string; kind: "animated" | "static"; selectedId: string; onSelect: (id: string) => void }) => (
  <View>
    <Text style={styles.groupTitle}>{title}</Text>
    <View style={styles.grid}>
      {BACKGROUNDS.filter((b) => b.kind === kind).map((background) => (
        <Choice key={background.id} selected={background.id === selectedId} onPress={() => onSelect(background.id)} label={`Fondo ${background.name}`} style={styles.half}>
          <View>
            <BackgroundThumb background={background} />
            {background.id === selectedId && (
              <View style={styles.check}>
                <Icon name="check" size={16} color="#ffffff" />
              </View>
            )}
          </View>
          <Text style={styles.choiceName}>{background.name}</Text>
        </Choice>
      ))}
    </View>
  </View>
)

// Cambia el fondo, el tamaño, el color y el estilo de la letra, y el modo rendimiento. Todo se ve al instante y se guarda en la cuenta.
const AppearanceScreen = ({ navigation }: Props) => {
  const { appearance, update, reset } = useAppearanceSettings(() =>
    notify.error("No se pudo guardar en tu cuenta", { description: "El cambio se ve en este teléfono, pero no en tus otros dispositivos." }),
  )
  useFontsVersion()

  // Para mostrar cómo se ve cada estilo de letra hay que tener todas cargadas
  useEffect(() => {
    FONTS.forEach((font) => ensureFont(font.id))
  }, [])

  const handleReset = () => {
    reset()
    notify.success("Apariencia restablecida")
  }

  return (
    <Screen>
      <ScreenHeader title="Apariencia" backLabel="Ajustes" onBack={navigation.goBack} />
      <Text style={styles.intro}>Los cambios se ven al instante y se guardan en tu cuenta: los verás igual en la app y en la web.</Text>

      <Section title="Fondo" text="Elige el fondo de toda la app. Los animados se mueven despacio; los estáticos se quedan quietos.">
        <View style={styles.groups}>
          <BackgroundGroup title="Animados" kind="animated" selectedId={appearance.background} onSelect={(background) => update({ background })} />
          <BackgroundGroup title="Estáticos" kind="static" selectedId={appearance.background} onSelect={(background) => update({ background })} />
        </View>
      </Section>

      <Section title="Tamaño de letra" text="Agranda o achica todo el texto de la app.">
        <View style={styles.row}>
          {TEXT_SIZES.map((size) => (
            <Choice key={size.id} selected={size.id === appearance.textSize} onPress={() => update({ textSize: size.id })} label={`Tamaño ${size.label}`} style={styles.quarter}>
              {/* Tamaño fijo en cada muestra, aunque cambie el de toda la app */}
              <NativeText style={[styles.sizeSample, { fontSize: 20 * size.scale }]}>Aa</NativeText>
              <Text style={styles.choiceLabel} numberOfLines={1} adjustsFontSizeToFit>
                {size.label}
              </Text>
            </Choice>
          ))}
        </View>
      </Section>

      <Section title="Color de letra" text="Colores claros elegidos para que siempre se lea bien sobre cualquier fondo.">
        <View style={styles.grid}>
          {TEXT_COLORS.map((color) => (
            <Choice key={color.id} selected={color.id === appearance.textColor} onPress={() => update({ textColor: color.id })} label={`Color ${color.label}`} style={styles.third}>
              <View style={[styles.swatch, { backgroundColor: color.hex }]} />
              <Text style={styles.choiceLabel}>{color.label}</Text>
            </Choice>
          ))}
        </View>
      </Section>

      <Section title="Estilo de letra">
        <View style={styles.fonts}>
          {FONTS.map((font) => {
            // Cada muestra se escribe con su propia fuente (cuando ya cargó); mientras, con la del teléfono
            const family = font.id !== "system" && isFontLoaded(font.id) ? { fontFamily: fontFamilyName(font.id, "600"), fontWeight: "normal" as const } : null
            const sample = family ? { fontFamily: fontFamilyName(font.id, "400"), fontWeight: "normal" as const } : null
            return (
              <Choice key={font.id} selected={font.id === appearance.fontFamily} onPress={() => update({ fontFamily: font.id })} label={`Estilo ${font.label}`}>
                <NativeText style={[styles.fontAa, family]}>Aa</NativeText>
                <NativeText style={[styles.fontSample, sample]}>Gastos del mes S/ 1,234.50</NativeText>
                <Text style={styles.choiceLabelLeft}>{font.label}</Text>
              </Choice>
            )
          })}
        </View>
      </Section>

      <Section title="Rendimiento">
        <Switch
          checked={appearance.performanceMode}
          onChange={(performanceMode) => update({ performanceMode })}
          label="Modo rendimiento"
          description="El fondo se queda quieto y las tarjetas no se desenfocan. Úsalo si tu teléfono va lento o para ahorrar batería."
        />
      </Section>

      <Button title="Restablecer" variant="ghost" onPress={handleReset} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  intro: { color: colors.textSecondary, fontSize: fontSize.sm, lineHeight: 20, marginBottom: 4 },
  sectionTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  sectionText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4, lineHeight: 19 },
  sectionBody: { marginTop: 14 },
  groups: { gap: 16 },
  groupTitle: { color: colors.textMuted, fontSize: fontSize.xs, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  row: { flexDirection: "row", gap: 8 },
  half: { width: "48%" },
  third: { width: "31%", alignItems: "center" },
  quarter: { flex: 1, alignItems: "center", paddingVertical: 12 },
  choice: { borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", backgroundColor: "rgba(255,255,255,0.05)", padding: 8 },
  choiceSelected: { borderColor: "rgba(255,255,255,0.75)", backgroundColor: "rgba(255,255,255,0.18)" },
  choiceName: { color: colors.text, fontSize: fontSize.sm, fontWeight: "600", marginTop: 8, marginLeft: 2 },
  choiceLabel: { color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 6, textAlign: "center" },
  choiceLabelLeft: { color: colors.textMuted, fontSize: fontSize.xs, marginTop: 4 },
  check: { position: "absolute", right: 6, top: 6, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.emerald },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" },
  sizeSample: { color: colors.text, fontWeight: "700" },
  fonts: { gap: 10 },
  fontAa: { color: colors.text, fontSize: 26, fontWeight: "700" },
  fontSample: { color: colors.textSecondary, fontSize: fontSize.md, marginTop: 2 },
})

export default AppearanceScreen
