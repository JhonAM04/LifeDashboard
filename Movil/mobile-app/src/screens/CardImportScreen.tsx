import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import Button from "../components/Button"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import CardStatementReview from "../components/import/CardStatementReview"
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
import { IMPORT_CARD_BANKS_TEXT, IMPORT_CARD_CURRENCY, IMPORT_CARD_INTRO, errorCode, importCardCurrencyText } from "../Utils/CardImport"
import { colors, fontSize } from "../theme"
import type { Bank, Category, CreditCard } from "../types/api"
import type { CardStatementPreview, ConfirmCardImportResult } from "../types/card-import"
import type { CreditCardValues } from "../components/finance/CreditCardSheet"
import Text from "../components/AppText"

type Props = NativeStackScreenProps<ProfileStackParamList, "ImportCard">

type Step = "upload" | "review" | "done"

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

// Importar el estado de cuenta de una tarjeta de crédito en tres pasos: elegir el PDF, revisar los movimientos y elegir la
// tarjeta, y ver el resultado. Es un flujo aparte del de cuentas (ImportScreen): acá todo termina asociado a una tarjeta.
const CardImportScreen = ({ navigation }: Props) => {
  const { apiGetCategories, apiGetBanks, apiGetCreditCards, apiCreateBank, apiCreateCreditCard, apiPreviewCardStatement, apiConfirmCardStatementImport } = useApi()
  const main: string = useMainCurrency()
  const blocked = main !== IMPORT_CARD_CURRENCY

  const [step, setStep] = useState<Step>("upload")
  const [categories, setCategories] = useState<Category[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [creditCards, setCreditCards] = useState<CreditCard[]>([])
  const [preview, setPreview] = useState<CardStatementPreview | null>(null)
  const [reading, setReading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [needsPassword, setNeedsPassword] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [result, setResult] = useState<ConfirmCardImportResult | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([apiGetCategories(), apiGetBanks(), apiGetCreditCards()])
      .then(([cats, bankList, cards]: [Category[], Bank[], CreditCard[]]) => {
        if (cancelled) return
        setCategories([...cats].sort((a, b) => a.name.localeCompare(b.name, "es")))
        setBanks(bankList)
        setCreditCards(cards)
      })
      .catch((error: unknown) => !cancelled && notify.error("No se pudieron cargar tus datos", { description: messageOf(error) }))
    return () => {
      cancelled = true
    }
  }, [apiGetCategories, apiGetBanks, apiGetCreditCards])

  const handleRead = async (pdf: UploadPdf, password?: string) => {
    setReading(true)
    setUploadError(null)
    try {
      const data: CardStatementPreview = await apiPreviewCardStatement({ file: pdf, password })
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

  const handleCreateCreditCard = async (values: CreditCardValues): Promise<CreditCard> => {
    try {
      const created: CreditCard = await apiCreateCreditCard(values)
      setCreditCards((prev) => [...prev, created])
      return created
    } catch (error) {
      notify.error("No se pudo crear la tarjeta", { description: messageOf(error) })
      throw error
    }
  }

  const handleCreateBank = async (name: string): Promise<Bank> => {
    try {
      const created: Bank = await apiCreateBank({ name })
      setBanks((prev) => [...prev, created])
      return created
    } catch (error) {
      notify.error("No se pudo crear el banco", { description: messageOf(error) })
      throw error
    }
  }

  const handleImport = async (request: unknown) => {
    setImporting(true)
    try {
      const data: ConfirmCardImportResult = await apiConfirmCardStatementImport(request)
      setResult(data)
      setStep("done")
      emit(FINANCE_UPDATED_EVENT)
      notify.success("Estado de cuenta importado", { description: `${data.expensesCreated + data.installmentsCreated} movimientos en ${data.creditCardName}` })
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
      <ScreenHeader title="Importar tarjeta de crédito" backLabel="Ajustes" onBack={navigation.goBack} />

      {blocked && (
        <GlassCard padding={20}>
          <View style={styles.blocked}>
            <Icon name="alert" size={20} color={colors.amberSoft} />
            <View style={styles.blockedText}>
              <Text style={styles.blockedTitle}>No disponible con tu moneda principal</Text>
              <Text style={styles.blockedBody}>{importCardCurrencyText(main)}</Text>
            </View>
          </View>
        </GlassCard>
      )}

      {!blocked && step === "upload" && (
        <StatementUpload
          busy={reading}
          needsPassword={needsPassword}
          error={uploadError}
          onRead={handleRead}
          title="Carga el estado de cuenta de tu tarjeta"
          intro={IMPORT_CARD_INTRO}
          banksText={IMPORT_CARD_BANKS_TEXT}
        />
      )}

      {step === "review" && preview && (
        <CardStatementReview
          preview={preview}
          categories={categories}
          creditCards={creditCards}
          banks={banks}
          importing={importing}
          onCreateCreditCard={handleCreateCreditCard}
          onCreateBank={handleCreateBank}
          onImport={handleImport}
          onCancel={restart}
        />
      )}

      {step === "done" && result && (
        <GlassCard padding={24}>
          <View style={styles.done}>
            <View style={styles.doneIcon}>
              <Icon name="check" size={28} color={colors.emeraldSoft} />
            </View>
            <Text style={styles.doneTitle}>¡Listo, tu tarjeta está al día!</Text>
            <Text style={styles.doneText}>
              {`Importamos ${result.expensesCreated} ${result.expensesCreated === 1 ? "gasto" : "gastos"}${
                result.installmentsCreated > 0 ? ` y ${result.installmentsCreated} ${result.installmentsCreated === 1 ? "compra a cuotas" : "compras a cuotas"}` : ""
              } en ${result.creditCardName}${
                result.skipped > 0 ? `; ${result.skipped} ${result.skipped === 1 ? "movimiento ya estaba" : "movimientos ya estaban"} importados y se omitió` : ""
              }. La deuda de la tarjeta quedó en ${formatMoney(result.balance)}.`}
            </Text>
            <View style={styles.doneActions}>
              <Button title="Ver mis finanzas" onPress={() => navigation.getParent()?.navigate("Finance" as never)} />
              <Button title="Importar otro estado de cuenta" variant="ghost" onPress={restart} />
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

export default CardImportScreen
