import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { PASSWORD_MAX, PASSWORD_RULE_TEXT, isValidPassword } from "../../Utils/Password"
import { colors, fontSize } from "../../theme"
import Field from "../Field"
import FormActions from "../FormActions"
import Icon from "../Icon"
import Sheet from "../Sheet"
import Text from "../AppText"

type Props = {
  open: boolean
  // Debe devolver una promesa y lanzar si es incorrecta (el mensaje se muestra bajo el campo)
  onVerify: (password: string) => Promise<void>
  // Debe devolver una promesa y lanzar si falla
  onSubmit: (values: { currentPassword: string; newPassword: string }) => Promise<void>
  onClose: () => void
}

const InlineAlert = ({ children }: { children: string }) => (
  <View style={styles.alert} accessibilityRole="alert">
    <Icon name="alert" size={14} color={colors.roseSoft} />
    <Text style={styles.alertText}>{children}</Text>
  </View>
)

const PasswordForm = ({ onVerify, onSubmit, onClose }: Omit<Props, "open">) => {
  const [step, setStep] = useState(1)
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [repeat, setRepeat] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const mismatch = repeat.length > 0 && next !== repeat
  const sameAsCurrent = next.length > 0 && next === current
  const newInvalid = next.length > 0 && !isValidPassword(next)
  const canChange = isValidPassword(next) && repeat !== "" && !mismatch && !sameAsCurrent

  const verify = async () => {
    setBusy(true)
    setError("")
    try {
      await onVerify(current)
      setStep(2)
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo verificar la contraseña.")
    } finally {
      setBusy(false)
    }
  }

  const change = async () => {
    setBusy(true)
    try {
      await onSubmit({ currentPassword: current, newPassword: next })
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para reintentar.
    } finally {
      setBusy(false)
    }
  }

  const steps = (
    <View style={styles.steps}>
      <Text style={styles.stepsText}>{`Paso ${step} de 2`}</Text>
      <View style={styles.bars}>
        {[1, 2].map((n) => (
          <View key={n} style={[styles.bar, n <= step && styles.barActive]} />
        ))}
      </View>
    </View>
  )

  if (step === 1) {
    return (
      <>
        {steps}
        <Field
          label="Contraseña actual"
          icon="lock"
          secure
          autoComplete="current-password"
          placeholder="Escribe tu contraseña actual"
          value={current}
          onChangeText={(v) => {
            setCurrent(v)
            setError("")
          }}
        />
        {!!error && <InlineAlert>{error}</InlineAlert>}
        <FormActions submitLabel={busy ? "Verificando..." : "Continuar"} onCancel={onClose} onSubmit={verify} disabled={current === ""} busy={busy} />
      </>
    )
  }

  return (
    <>
      {steps}
      <View style={styles.verified}>
        <Icon name="check" size={16} color="#a7f3d0" />
        <Text style={styles.verifiedText}>Contraseña actual verificada</Text>
      </View>

      <Field label="Nueva contraseña" icon="lock" secure autoComplete="new-password" placeholder="Escribe la nueva contraseña" value={next} onChangeText={setNext} maxLength={PASSWORD_MAX} />
      {newInvalid && <InlineAlert>{PASSWORD_RULE_TEXT}</InlineAlert>}
      {sameAsCurrent && <InlineAlert>La nueva contraseña debe ser distinta de la actual</InlineAlert>}

      <Field label="Repite la nueva contraseña" icon="lock" secure autoComplete="new-password" placeholder="Vuelve a escribirla" value={repeat} onChangeText={setRepeat} maxLength={PASSWORD_MAX} />
      {mismatch && <InlineAlert>Las contraseñas no coinciden</InlineAlert>}

      <FormActions submitLabel={busy ? "Guardando..." : "Cambiar contraseña"} onCancel={onClose} onSubmit={change} disabled={!canChange} busy={busy} />
    </>
  )
}

// Cambio de contraseña en dos pasos: primero se comprueba la actual y solo entonces aparece la nueva (con su repetición).
const ChangePasswordSheet = ({ open, onVerify, onSubmit, onClose }: Props) => (
  <Sheet open={open} onClose={onClose} title="Cambiar contraseña" description="Por seguridad, confirma primero tu contraseña actual">
    <PasswordForm onVerify={onVerify} onSubmit={onSubmit} onClose={onClose} />
  </Sheet>
)

const styles = StyleSheet.create({
  steps: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepsText: { color: colors.textMuted, fontSize: fontSize.xs },
  bars: { flexDirection: "row", gap: 6 },
  bar: { width: 32, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.15)" },
  barActive: { backgroundColor: colors.violet },
  alert: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: -6 },
  alertText: { color: colors.roseSoft, fontSize: fontSize.xs, flex: 1 },
  verified: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(110,231,183,0.25)",
    backgroundColor: "rgba(16,185,129,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  verifiedText: { color: "#a7f3d0", fontSize: fontSize.xs },
})

export default ChangePasswordSheet
