import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import Button from "../components/Button"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import StatementReview from "../components/import/StatementReview"
import StatementUpload from "../components/import/StatementUpload"
import Screen from "../components/Screen"
import ScreenHeader from "../components/ScreenHeader"
import useApi from "../Hooks/UseApi"
import useMainCurrency from "../Hooks/UseCurrency"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { notify } from "../Platform/notify"
import type { UploadPdf } from "../Platform/upload"
import { emit } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../Utils/Finance"
import { formatMoney } from "../Utils/Format"
import { IMPORT_CURRENCY, errorCode, importCurrencyText } from "../Utils/Import"
import { colors, fontSize } from "../theme"
import type { Category } from "../types/api"
import type { ImportResult, StatementPreview } from "../types/import"
import Text from "../components/AppText"

type Props = NativeStackScreenProps<ProfileStackParamList, "Import">

type Step = "upload" | "review" | "done"

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

// Importar el estado de cuenta de un banco en tres pasos: elegir el PDF, revisar lo que se leyó y ver el resultado.
const ImportScreen = ({ navigation }: Props) => {
  const { apiGetCategories, apiPreviewStatement, apiConfirmStatementImport } = useApi()
  // Los estados de cuenta que se leen son en soles: con otra moneda principal no se pueden importar
  const main: string = useMainCurrency()
  const blocked = main !== IMPORT_CURRENCY

  const [step, setStep] = useState<Step>("upload")
  const [categories, setCategories] = useState<Category[]>([])
  const [preview, setPreview] = useState<StatementPreview | null>(null)
  const [reading, setReading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [needsPassword, setNeedsPassword] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)

  useEffect(() => {
    let cancelled = false
    apiGetCategories()
      .then((data: Category[]) => !cancelled && setCategories([...data].sort((a, b) => a.name.localeCompare(b.name, "es"))))
      .catch((error: unknown) => !cancelled && notify.error("No se pudieron cargar tus categorías", { description: messageOf(error) }))
    return () => {
      cancelled = true
    }
  }, [apiGetCategories])

  const handleRead = async (pdf: UploadPdf, password?: string) => {
    setReading(true)
    setUploadError(null)
    try {
      const data: StatementPreview = await apiPreviewStatement({ file: pdf, password })
      setPreview(data)
      setNeedsPassword(false)
      setStep("review")
    } catch (error) {
      const code = errorCode(error)
      if (code === "password_required" || code === "wrong_password") {
        setNeedsPassword(true)
        setUploadError(code === "wrong_password" ? (messageOf(error) ?? null) : null)
      } else {
        setNeedsPassword(false)
        setUploadError(messageOf(error) ?? "No se pudo leer el archivo.")
      }
      throw error
    } finally {
      setReading(false)
    }
  }

  const handleImport = async (request: unknown) => {
    setImporting(true)
    try {
      const data: ImportResult = await apiConfirmStatementImport(request)
      setResult(data)
      setStep("done")
      emit(FINANCE_UPDATED_EVENT)
      notify.success("Estado de cuenta importado", { description: `${plural(data.expensesCreated, "gasto", "gastos")} y ${plural(data.incomesCreated, "ingreso", "ingresos")}` })
    } catch (error) {
      notify.error("No se pudo importar", { description: messageOf(error) })
      throw error
    } finally {
      setImporting(false)
    }
  }

  const restart = () => {
    setPreview(null)
    setResult(null)
    setNeedsPassword(false)
    setUploadError(null)
    setStep("upload")
  }

  return (
    <Screen>
      <ScreenHeader title="Importar estado de cuenta" backLabel="Ajustes" onBack={navigation.goBack} />

      {blocked && (
        <GlassCard padding={20}>
          <View style={styles.blocked}>
            <Icon name="alert" size={20} color={colors.amberSoft} />
            <View style={styles.blockedText}>
              <Text style={styles.blockedTitle}>No disponible con tu moneda principal</Text>
              <Text style={styles.blockedBody}>{importCurrencyText(main)}</Text>
            </View>
          </View>
        </GlassCard>
      )}

      {!blocked && step === "upload" && <StatementUpload busy={reading} needsPassword={needsPassword} error={uploadError} onRead={handleRead} />}

      {step === "review" && preview && (
        <StatementReview preview={preview} categories={categories} importing={importing} onImport={handleImport} onCancel={restart} />
      )}

      {step === "done" && result && (
        <GlassCard padding={24}>
          <View style={styles.done}>
            <View style={styles.doneIcon}>
              <Icon name="check" size={28} color={colors.emeraldSoft} />
            </View>
            <Text style={styles.doneTitle}>¡Listo, tus movimientos están cargados!</Text>
            <Text style={styles.doneText}>
              {`Importamos ${plural(result.expensesCreated, "gasto", "gastos")} y ${plural(result.incomesCreated, "ingreso", "ingresos")}${
                result.skipped > 0 ? `; ${plural(result.skipped, "movimiento ya estaba", "movimientos ya estaban")} y se omitió` : ""
              }.${result.spendableBalance != null ? ` Tu saldo disponible quedó en ${formatMoney(result.spendableBalance)}.` : ""}`}
            </Text>
            <View style={styles.doneActions}>
              <Button title="Ver mis finanzas" onPress={() => navigation.getParent()?.navigate("Finance" as never)} />
              <Button title="Importar otro mes" variant="ghost" onPress={restart} />
            </View>
          </View>
        </GlassCard>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  blocked: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  blockedText: { flex: 1 },
  blockedTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: "700" },
  blockedBody: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 4, lineHeight: 19 },
  done: { alignItems: "center" },
  doneIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(52,211,153,0.15)" },
  doneTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: "700", marginTop: 16, textAlign: "center" },
  doneText: { color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 6, textAlign: "center", lineHeight: 20 },
  doneActions: { alignSelf: "stretch", gap: 12, marginTop: 22 },
})

export default ImportScreen
