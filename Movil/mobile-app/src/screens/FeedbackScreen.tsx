import { useState } from "react"
import { Platform, StyleSheet, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import Constants from "expo-constants"
import Button from "../components/Button"
import ChipSelect from "../components/ChipSelect"
import Field from "../components/Field"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import Screen from "../components/Screen"
import ScreenHeader from "../components/ScreenHeader"
import Skeleton from "../components/Skeleton"
import useApi from "../Hooks/UseApi"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { notify } from "../Platform/notify"
import useProfileState from "../state/useProfileState"
import { colors, fontSize } from "../theme"
import type { Profile } from "../types/api"
import { FEEDBACK_GENDERS, FEEDBACK_LIMITS, FEEDBACK_SUBJECTS, validateFeedback } from "../Utils/Feedback"
import Text from "../components/AppText"

type Props = NativeStackScreenProps<ProfileStackParamList, "Feedback">

type FeedbackValues = { name: string; age: number | null; gender: string | null; subject: string; message: string }

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

const emptyForm = (profile: Profile | null) => ({
  name: profile?.fullName ?? "",
  age: profile?.age != null ? String(profile.age) : "",
  gender: "",
  subject: "",
  message: "",
})

type FormProps = { profile: Profile | null; onSend: (values: FeedbackValues) => Promise<void>; onCancel: () => void }

// Formulario del reporte. El correo de la cuenta viaja con él (el servidor lo toma de la sesión) para poder responder.
const FeedbackForm = ({ profile, onSend, onCancel }: FormProps) => {
  const [form, setForm] = useState(() => emptyForm(profile))
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({})
  const [sending, setSending] = useState(false)

  const set = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const submit = async () => {
    const found = validateFeedback(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSending(true)
    try {
      await onSend({
        name: form.name.trim(),
        age: form.age.trim() === "" ? null : Number(form.age),
        gender: form.gender || null,
        subject: form.subject,
        message: form.message.trim(),
      })
    } catch {
      // Quien llama ya avisó del error; el formulario conserva lo escrito.
    } finally {
      setSending(false)
    }
  }

  return (
    <GlassCard padding={20}>
      <Text style={styles.cardTitle}>Cuéntanos qué pasó</Text>
      <Text style={styles.cardText}>Lo leemos nosotros directamente. Tu edad y género son opcionales y solo nos ayudan a entender a quién le pasa.</Text>

      <View style={styles.form}>
        <Field label="Nombre" icon="user" autoComplete="name" maxLength={FEEDBACK_LIMITS.nameMax} value={form.name} onChangeText={(v) => set("name", v)} error={errors.name} />

        <Field label="Edad" hint="Opcional" icon="calendar" keyboardType="number-pad" maxLength={3} value={form.age} onChangeText={(v) => set("age", v.replace(/\D/g, ""))} error={errors.age} />

        <ChipSelect label="Género" hint="Opcional" options={FEEDBACK_GENDERS} value={form.gender} onChange={(v) => set("gender", v)} clearable />

        <ChipSelect label="Asunto" options={FEEDBACK_SUBJECTS} value={form.subject} onChange={(v) => set("subject", v)} error={errors.subject} />

        <View>
          <Field
            label="Detalle"
            hint="Cuéntalo con todo el detalle que puedas"
            multiline
            maxLength={FEEDBACK_LIMITS.messageMax}
            placeholder="Qué estabas haciendo, qué esperabas que pasara y qué pasó en realidad..."
            value={form.message}
            onChangeText={(v) => set("message", v)}
            error={errors.message}
          />
          <Text style={styles.counter}>
            {form.message.length} / {FEEDBACK_LIMITS.messageMax}
          </Text>
        </View>

        <View style={styles.mailRow}>
          <Icon name="mail" size={16} color={colors.textMuted} />
          <Text style={styles.mailText}>
            Te responderemos a <Text style={styles.mailStrong}>{profile?.email ?? "el correo de tu cuenta"}</Text>.
          </Text>
        </View>

        <View style={styles.actions}>
          <Button title="Cancelar" variant="ghost" onPress={onCancel} disabled={sending} style={styles.action} />
          <Button title={sending ? "Enviando..." : "Enviar reporte"} onPress={submit} disabled={sending} style={styles.action} />
        </View>
      </View>
    </GlassCard>
  )
}

const Sent = ({ onAnother, onBack }: { onAnother: () => void; onBack: () => void }) => (
  <GlassCard padding={24}>
    <View style={styles.sent}>
      <View style={styles.sentIcon}>
        <Icon name="check" size={28} color={colors.emeraldSoft} />
      </View>
      <Text style={styles.sentTitle}>¡Gracias por avisarnos!</Text>
      <Text style={styles.sentText}>Recibimos tu reporte. Lo revisaremos y, si hace falta, te escribiremos al correo de tu cuenta.</Text>
      <View style={styles.sentActions}>
        <Button title="Volver a Ajustes" onPress={onBack} />
        <Button title="Enviar otro reporte" variant="ghost" onPress={onAnother} />
      </View>
    </View>
  </GlassCard>
)

const FeedbackScreen = ({ navigation }: Props) => {
  const { apiSendFeedback } = useApi()
  const { profile, loading } = useProfileState()
  const [sent, setSent] = useState(false)
  // Cambia al enviar otro reporte para que el formulario arranque limpio
  const [round, setRound] = useState(0)

  const handleSend = async (values: FeedbackValues) => {
    try {
      await apiSendFeedback({ ...values, platform: Platform.OS, appVersion: Constants.expoConfig?.version ?? null })
      setSent(true)
    } catch (error) {
      notify.error("No se pudo enviar el reporte", { description: messageOf(error) })
      throw error
    }
  }

  return (
    <Screen>
      <ScreenHeader title="Reportar problema o mejora" backLabel="Ajustes" onBack={navigation.goBack} />

      {loading ? (
        <Skeleton height={520} />
      ) : sent ? (
        <Sent
          onBack={navigation.goBack}
          onAnother={() => {
            setSent(false)
            setRound((r) => r + 1)
          }}
        />
      ) : (
        <FeedbackForm key={round} profile={profile} onSend={handleSend} onCancel={navigation.goBack} />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  cardText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2, lineHeight: 19 },
  form: { gap: 16, marginTop: 18 },
  counter: { color: colors.textFaint, fontSize: fontSize.xs, textAlign: "right", marginTop: 6 },
  mailRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  mailText: { flex: 1, color: colors.textMuted, fontSize: fontSize.xs },
  mailStrong: { color: colors.textSecondary, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 12, paddingTop: 4 },
  action: { flex: 1 },
  sent: { alignItems: "center" },
  sentIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(52,211,153,0.15)" },
  sentTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "700", marginTop: 16, textAlign: "center" },
  sentText: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 6, textAlign: "center", lineHeight: 20 },
  sentActions: { alignSelf: "stretch", gap: 12, marginTop: 22 },
})

export default FeedbackScreen
