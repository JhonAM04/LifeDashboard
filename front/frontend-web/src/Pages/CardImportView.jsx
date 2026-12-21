import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import CardStatementReview from "../Components/Import/CardStatementReview"
import StatementUpload from "../Components/Import/StatementUpload"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import useApi from "../Hooks/UseApi"
import useMainCurrency from "../Hooks/UseCurrency"
import { Paths } from "../Routes/Route"
import { emit } from "../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../Utils/Finance"
import { formatMoney } from "../Utils/Format"
import { IMPORT_CARD_CURRENCY, errorCode, importCardCurrencyText, IMPORT_CARD_INTRO, IMPORT_CARD_BANKS_TEXT } from "../Utils/CardImport"

// Importar el estado de cuenta de una tarjeta de crédito en tres pasos: elegir el PDF, revisar los movimientos y elegir la
// tarjeta, y ver el resultado. Es un flujo aparte del de cuentas (ImportView): acá todo termina asociado a una tarjeta.
const CardImportView = () => {
  const { apiGetCategories, apiGetBanks, apiGetCreditCards, apiCreateBank, apiCreateCreditCard, apiPreviewCardStatement, apiConfirmCardStatementImport } = useApi()
  const main = useMainCurrency()
  const blocked = main !== IMPORT_CARD_CURRENCY

  const [step, setStep] = useState("upload")
  const [categories, setCategories] = useState([])
  const [banks, setBanks] = useState([])
  const [creditCards, setCreditCards] = useState([])
  const [preview, setPreview] = useState(null)
  const [reading, setReading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [needsPassword, setNeedsPassword] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([apiGetCategories(), apiGetBanks(), apiGetCreditCards()])
      .then(([cats, bankList, cards]) => {
        if (cancelled) return
        setCategories([...cats].sort((a, b) => a.name.localeCompare(b.name, "es")))
        setBanks(bankList)
        setCreditCards(cards)
      })
      .catch((error) => !cancelled && toast.error("No se pudieron cargar tus datos", { description: error.message }))
    return () => {
      cancelled = true
    }
  }, [apiGetCategories, apiGetBanks, apiGetCreditCards])

  const handleRead = async (file, password) => {
    setReading(true)
    setUploadError(null)
    try {
      const data = await apiPreviewCardStatement({ file, password })
      setPreview(data)
      setNeedsPassword(false)
      setStep("review")
    } catch (error) {
      const code = errorCode(error)
      if (code === "password_required" || code === "wrong_password") {
        setNeedsPassword(true)
        setUploadError(code === "wrong_password" ? error.message : null)
      } else {
        setNeedsPassword(false)
        setUploadError(error.message)
      }
      throw error
    } finally {
      setReading(false)
    }
  }

  const handleCreateCreditCard = async (values) => {
    try {
      const created = await apiCreateCreditCard(values)
      setCreditCards((prev) => [...prev, created])
      return created
    } catch (error) {
      toast.error("No se pudo crear la tarjeta", { description: error.message })
      throw error
    }
  }

  const handleCreateBank = async (values) => {
    try {
      const created = await apiCreateBank(values)
      setBanks((prev) => [...prev, created])
      return created
    } catch (error) {
      toast.error("No se pudo crear el banco", { description: error.message })
      throw error
    }
  }

  const handleImport = async (request) => {
    setImporting(true)
    try {
      const data = await apiConfirmCardStatementImport(request)
      setResult(data)
      setStep("done")
      emit(FINANCE_UPDATED_EVENT)
      toast.success("Estado de cuenta importado", { description: `${data.expensesCreated + data.installmentsCreated} movimientos en ${data.creditCardName}` })
    } catch (error) {
      toast.error("No se pudo importar", { description: error.message })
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
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <Link
          to={Paths.Settings}
          className="inline-flex items-center gap-1 text-sm text-white/55 transition hover:text-white focus:outline-none focus-visible:underline"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Ajustes
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Importar tarjeta de crédito</h1>
      </header>

      {blocked && (
        <GlassCard className="p-6 sm:p-8" delay={0}>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 text-amber-200">
              <Icon name="alert" className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold">No disponible con tu moneda principal</h3>
              <p className="mt-1 text-sm text-white/60">{importCardCurrencyText(main)}</p>
            </div>
          </div>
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
        <GlassCard className="p-6 text-center sm:p-8" delay={0}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
            <Icon name="check" className="h-7 w-7" />
          </span>
          <h3 className="mt-4 text-xl font-semibold">¡Listo, tu tarjeta está al día!</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/60">
            Importamos {result.expensesCreated} {result.expensesCreated === 1 ? "gasto" : "gastos"}
            {result.installmentsCreated > 0 ? ` y ${result.installmentsCreated} ${result.installmentsCreated === 1 ? "compra a cuotas" : "compras a cuotas"}` : ""} en{" "}
            {result.creditCardName}
            {result.skipped > 0 ? `; ${result.skipped} ${result.skipped === 1 ? "movimiento ya estaba" : "movimientos ya estaban"} importados y se omitió` : ""}. La
            deuda de la tarjeta quedó en {formatMoney(result.balance)}.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={restart}
              className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"
            >
              Importar otro estado de cuenta
            </button>
            <Link
              to={Paths.Finance}
              className="rounded-xl bg-linear-to-r from-violet-500 via-fuchsia-500 to-cyan-500 px-6 py-2.5 text-center text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30"
            >
              Ver mis finanzas
            </Link>
          </div>
        </GlassCard>
      )}
    </div>
  )
}

export default CardImportView
