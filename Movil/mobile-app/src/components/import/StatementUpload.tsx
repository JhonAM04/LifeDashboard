import { useState } from "react"
import { StyleSheet, View } from "react-native"
import * as DocumentPicker from "expo-document-picker"
import { UploadPdf } from "../../Platform/upload"
import { IMPORT_BANKS_TEXT, IMPORT_INTRO, PDF_PASSWORD_HINT } from "../../Utils/Import"
import { colors, fontSize, radius } from "../../theme"
import Button from "../Button"
import Field from "../Field"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Text from "../AppText"

const MAX_BYTES = 5 * 1024 * 1024

type Props = {
  busy: boolean
  needsPassword: boolean
  error: string | null
  // Debe devolver una promesa (y lanzar si falla, quien llama ya mostró el motivo)
  onRead: (pdf: UploadPdf, password?: string) => Promise<void>
  // title/intro/banksText son los de un estado de cuenta de banco por defecto; el import de tarjeta de crédito los cambia.
  title?: string
  intro?: string
  banksText?: string
}

// Primer paso: explicar qué se puede importar y elegir el PDF desde el teléfono. Si el PDF tiene contraseña, la pide.
const StatementUpload = ({
  busy,
  needsPassword,
  error,
  onRead,
  title = "Carga tus movimientos de meses anteriores",
  intro = IMPORT_INTRO,
  banksText = IMPORT_BANKS_TEXT,
}: Props) => {
  const [pdf, setPdf] = useState<UploadPdf | null>(null)
  const [password, setPassword] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)

  const pick = async () => {
    setLocalError(null)
    let picked: DocumentPicker.DocumentPickerAsset
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true })
      if (result.canceled || !result.assets[0]) return
      picked = result.assets[0]
    } catch {
      setLocalError("No se pudo abrir el selector de archivos.")
      return
    }

    if (picked.size && picked.size > MAX_BYTES) {
      setLocalError("El archivo es demasiado pesado (el máximo es 5 MB).")
      return
    }

    const chosen: UploadPdf = { uri: picked.uri, name: picked.name, file: picked.file }
    setPdf(chosen)
    setPassword("")
    onRead(chosen).catch(() => undefined)
  }

  const shownError = localError ?? error

  return (
    <GlassCard padding={20}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{intro}</Text>
      <View style={styles.banks}>
        <Icon name="bank" size={16} color={colors.cyan} />
        <Text style={styles.banksText}>{banksText}</Text>
      </View>

      <View style={styles.drop}>
        <View style={styles.dropIcon}>
          <Icon name="arrowDown" size={26} color={colors.textSecondary} />
        </View>
        <Text style={styles.dropTitle}>{pdf ? pdf.name : "Elige el PDF de tu estado de cuenta"}</Text>
        <Text style={styles.dropHint}>Hasta 5 MB</Text>
        <Button title={busy ? "Leyendo..." : pdf ? "Elegir otro PDF" : "Elegir PDF"} onPress={pick} disabled={busy} style={styles.pickButton} />
      </View>

      {needsPassword && !!pdf && (
        <View style={styles.password}>
          <Field label="Contraseña del PDF" hint={PDF_PASSWORD_HINT} icon="lock" secure value={password} onChangeText={setPassword} autoCapitalize="none" />
          <Button title={busy ? "Leyendo..." : "Leer el PDF"} onPress={() => onRead(pdf, password).catch(() => undefined)} disabled={busy || !password} />
        </View>
      )}

      {!!shownError && (
        <View style={styles.error} accessibilityRole="alert">
          <Icon name="alert" size={16} color={colors.roseSoft} />
          <Text style={styles.errorText}>{shownError}</Text>
        </View>
      )}

      <View style={styles.privacy}>
        <Icon name="lock" size={14} color={colors.textMuted} />
        <Text style={styles.privacyText}>
          Tu PDF se lee en el momento y no se guarda. Solo se guardan los movimientos que tú confirmes, nunca tu DNI ni tus datos de cuenta.
        </Text>
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  text: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 6, lineHeight: 20 },
  banks: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  banksText: { flex: 1, color: colors.textSecondary, fontSize: fontSize.sm },
  drop: {
    alignItems: "center",
    marginTop: 18,
    borderRadius: radius.card - 6,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  dropIcon: { width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  dropTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "600", marginTop: 12, textAlign: "center" },
  dropHint: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 4 },
  pickButton: { marginTop: 16, alignSelf: "stretch" },
  password: { gap: 12, marginTop: 16 },
  error: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 14,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: "rgba(253,164,175,0.3)",
    backgroundColor: "rgba(244,63,94,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: { flex: 1, color: colors.roseSoft, fontSize: fontSize.sm, lineHeight: 19 },
  privacy: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 16 },
  privacyText: { flex: 1, color: colors.textMuted, fontSize: fontSize.xs, lineHeight: 17 },
})

export default StatementUpload
