import { useState } from "react"
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { useAuth } from "../auth/AuthProvider"
import Button from "../components/Button"
import Field from "../components/Field"
import CountryPicker from "../components/finance/CountryPicker"
import CurrencyPicker from "../components/finance/CurrencyPicker"
import GlassCard from "../components/GlassCard"
import Segmented from "../components/Segmented"
import useApi from "../Hooks/UseApi"
import useEmailVerification, { CODE_LIFETIME_MINUTES } from "../Hooks/UseEmailVerification"
import { notify } from "../Platform/notify"
import { DEFAULT_COUNTRY, currencyForCountry } from "../Utils/Countries"
import { DEFAULT_CURRENCY } from "../Utils/Currencies"
import { PASSWORD_MAX, PASSWORD_RULE_TEXT, isValidPassword } from "../Utils/Password"
import { colors, fontSize } from "../theme"
import Text from "../components/AppText"

type Mode = "login" | "register"

const MODES: { value: Mode; label: string }[] = [
  { value: "login", label: "Iniciar sesión" },
  { value: "register", label: "Registrarse" },
]

// País y moneda principal que se piden al registrarse (la moneda se sugiere según el país y se puede cambiar)
const INITIAL_FORM = { fullName: "", email: "", password: "", country: DEFAULT_COUNTRY as string, currency: DEFAULT_CURRENCY as string }

// Inicio de sesión y registro en una sola pantalla, igual que en la web.
const LoginScreen = () => {
  const insets = useSafeAreaInsets()
  const { signIn } = useAuth()
  const { apiLogin } = useApi()
  const verification = useEmailVerification()

  const [mode, setMode] = useState<Mode>("login")
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(false)

  const isRegister = mode === "register"
  const busy = loading || verification.loading
  const credentialsReady = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    isValidPassword(form.password) && form.fullName.trim() !== ""
  const passwordInvalid = form.password.length > 0 && !isValidPassword(form.password)
  const canSend = credentialsReady && !busy && verification.resendSeconds === 0
  const canSubmit = !busy && (isRegister ? verification.canVerify : form.email.trim() !== "" && isValidPassword(form.password))
  const credentialsLocked = busy || (isRegister && !!verification.pendingEmail)

  const update = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  // Elegir el país sugiere su moneda
  const changeCountry = (country: string) => setForm((prev) => ({ ...prev, country, currency: currencyForCountry(country) ?? prev.currency }))

  const changeMode = (next: Mode) => {
    if (next === mode || busy) return
    verification.resetVerification()
    setMode(next)
    setForm((prev) => ({ ...prev, password: "" }))
  }

  const sendCode = async () => {
    if (!canSend) return
    try {
      if (await verification.sendCode(form)) {
        notify.success("Código enviado", { description: `Revisa tu correo e ingresa los 6 dígitos. Expira en ${CODE_LIFETIME_MINUTES} minutos.` })
      }
    } catch (error) {
      notify.error("No se pudo enviar el código", { description: (error as Error).message })
    }
  }

  const changeRegistrationEmail = () => {
    if (busy) return
    verification.resetVerification()
    setForm(INITIAL_FORM)
  }

  const submit = async () => {
    if (!canSubmit) return
    if (!isRegister) setLoading(true)
    try {
      const credentials = { ...form, email: form.email.trim(), fullName: form.fullName.trim() }
      if (isRegister) {
        const session = await verification.verifyCode()
        if (!session) return
        notify.success("Cuenta creada", { description: "Tu correo ha sido verificado." })
        signIn()
      } else {
        const { fullName } = await apiLogin(credentials)
        notify.success(`¡Bienvenido, ${fullName}!`)
        signIn()
      }
    } catch (error) {
      notify.error(isRegister ? "No se pudo crear la cuenta" : "No se pudo iniciar sesión", {
        description: (error as Error).message,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    // "padding" también en Android: con la pantalla de borde a borde el sistema ya no reduce la ventana al abrir el teclado,
    // así que sin esto el teclado tapa los campos. Si el contenido no cabe, el ScrollView deja desplazarse hasta el campo activo.
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brand}>
          <View style={styles.chip}>
            <View style={styles.dot} />
            <Text style={styles.chipText}>Tu vida, en un solo lugar</Text>
          </View>
          <Text style={styles.title}>
            Life <Text style={styles.titleAccent}>Dashboard</Text>
          </Text>
          <Text style={styles.subtitle}>
            Gestiona tu dinero, tus tareas y tus recordatorios desde un único panel pensado para ti.
          </Text>
        </View>

        <GlassCard padding={24} intensity={45}>
          <Text style={styles.cardTitle}>{isRegister ? "Crea tu cuenta" : "Bienvenido de nuevo"}</Text>
          <Text style={styles.cardSubtitle}>{isRegister ? "Empieza a tomar el control de tu vida" : "Ingresa para ver tu panel"}</Text>

          <View style={styles.segmented}>
            <Segmented options={MODES} value={mode} onChange={changeMode} />
          </View>

          <View style={styles.form}>
            {isRegister && (
              <Field
                label="Nombre completo"
                icon="user"
                placeholder="Tu nombre y apellido"
                autoComplete="name"
                textContentType="name"
                value={form.fullName}
                onChangeText={update("fullName")}
                editable={!credentialsLocked}
                disabledLook={credentialsLocked}
              />
            )}
            {isRegister && (
              <>
                <CountryPicker value={form.country} onChange={changeCountry} disabled={credentialsLocked} />
                <CurrencyPicker label="Moneda principal" value={form.currency} onChange={update("currency")} disabled={credentialsLocked} />
                <Text style={styles.verificationHint}>Con ella verás tu saldo y tus gráficos. Después de tu primer movimiento ya no se puede cambiar.</Text>
              </>
            )}
            <Field
              label="Correo electrónico"
              icon="mail"
              placeholder="tu@correo.com"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              value={form.email}
              onChangeText={update("email")}
              editable={!credentialsLocked}
              disabledLook={credentialsLocked}
            />
            <Field
              label="Contraseña"
              icon="lock"
              placeholder="••••••••"
              secure
              autoCapitalize="none"
              autoComplete={isRegister ? "new-password" : "current-password"}
              textContentType={isRegister ? "newPassword" : "password"}
              value={form.password}
              onChangeText={update("password")}
              editable={!credentialsLocked}
              disabledLook={credentialsLocked}
              maxLength={PASSWORD_MAX}
              error={passwordInvalid ? PASSWORD_RULE_TEXT : undefined}
              onSubmitEditing={canSubmit ? submit : undefined}
            />
            {isRegister && (
              <View style={styles.verification}>
                <Field
                  label="Código de verificación"
                  hint="6 dígitos"
                  icon="check"
                  placeholder="000000"
                  keyboardType="number-pad"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={6}
                  value={verification.code}
                  onChangeText={verification.updateCode}
                  editable={!busy && !!verification.pendingEmail}
                  disabledLook={busy || !verification.pendingEmail}
                  error={verification.codeError}
                  accessibilityLabel="Código de verificación de 6 dígitos"
                  onSubmitEditing={canSubmit ? submit : undefined}
                />
                <Text style={styles.verificationHint} accessibilityLiveRegion="polite">
                  {verification.pendingEmail
                    ? `Enviamos el código a ${verification.pendingEmail}. Revisa también la carpeta de spam. Expira en ${CODE_LIFETIME_MINUTES} minutos.`
                    : "Completa tus datos y solicita el código para verificar tu correo."}
                </Text>
                <Button
                  title={verification.loading ? "Procesando..." : verification.resendSeconds > 0
                    ? `Reenviar en ${verification.resendSeconds}s`
                    : verification.pendingEmail ? "Reenviar código" : "Enviar código"}
                  onPress={sendCode}
                  disabled={!canSend}
                  variant="ghost"
                  compact
                />
                {!!verification.pendingEmail && (
                  <Pressable onPress={changeRegistrationEmail} disabled={busy} hitSlop={8} accessibilityRole="button">
                    <Text style={styles.changeEmail}>Usar otro correo</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>

          <Button
            title={busy ? "Procesando..." : isRegister ? "Crear cuenta" : "Iniciar sesión"}
            onPress={submit}
            disabled={!canSubmit}
            style={styles.submit}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{isRegister ? "¿Ya tienes una cuenta? " : "¿Aún no tienes cuenta? "}</Text>
            <Pressable onPress={() => changeMode(isRegister ? "login" : "register")} disabled={busy} hitSlop={8}>
              <Text style={styles.switchLink}>{isRegister ? "Inicia sesión" : "Regístrate"}</Text>
            </Pressable>
          </View>
        </GlassCard>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, gap: 28 },
  brand: { alignItems: "center", gap: 14 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.glassFill,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.emerald },
  chipText: { color: "rgba(255,255,255,0.8)", fontSize: fontSize.xs, fontWeight: "600", letterSpacing: 0.3 },
  title: { color: colors.text, fontSize: 40, fontWeight: "800", letterSpacing: -1 },
  titleAccent: { color: colors.violetSoft },
  subtitle: { color: colors.textSecondary, fontSize: fontSize.md, textAlign: "center", lineHeight: 22, maxWidth: 320 },
  cardTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "700" },
  cardSubtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4 },
  segmented: { marginTop: 22 },
  form: { marginTop: 20, gap: 14 },
  submit: { marginTop: 26 },
  verification: { gap: 10 },
  verificationHint: { color: colors.textMuted, fontSize: fontSize.xs, lineHeight: 18 },
  changeEmail: { color: colors.textSecondary, fontSize: fontSize.xs, textAlign: "center", paddingVertical: 4 },
  switchRow: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
  switchText: { color: colors.textMuted, fontSize: fontSize.sm },
  switchLink: { color: colors.text, fontSize: fontSize.sm, fontWeight: "700" },
})

export default LoginScreen
