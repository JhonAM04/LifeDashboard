import { useEffect, useState } from "react"
import useApi from "../../Hooks/UseApi"
import { notify } from "../../Platform/notify"
import { todayString } from "../../Utils/Dates"
import { emit } from "../../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../../Utils/Finance"
import { formatMoney } from "../../Utils/Format"
import { markIncomesPromptDone, resetIncomesPrompt } from "../../Utils/Prompts"
import type { Income } from "../../types/api"
import ReceiveIncomeSheet from "./ReceiveIncomeSheet"

// Vive en la raíz de la app: al abrirla, si hay ingresos programados cuya fecha ya llegó,
// pregunta uno por uno cuánto destinar a ahorro. Antes de su fecha no aparece nada.
const DueIncomePrompt = () => {
  const { apiGetIncomes, apiReceiveIncome } = useApi()
  const [queue, setQueue] = useState<Income[]>([])

  useEffect(() => {
    let cancelled = false
    const today = todayString()
    resetIncomesPrompt()

    apiGetIncomes()
      .then((incomes: Income[]) => {
        if (cancelled) return
        const due = incomes.filter((i) => !i.isReceived && i.incomeDate <= today)
        setQueue(due)
        if (due.length === 0) markIncomesPromptDone()
      })
      .catch(() => {
        // Es un aviso secundario: si falla, la pantalla de Finanzas igual muestra el error.
        markIncomesPromptDone()
      })

    return () => {
      cancelled = true
    }
  }, [apiGetIncomes])

  const current = queue[0] ?? null

  const handleConfirm = async (percentage: number, exchangeRate: number | null) => {
    if (!current) return
    try {
      const income: Income = await apiReceiveIncome(current.id, percentage, exchangeRate)
      notify.success("Ingreso confirmado", { description: `${income.description} · ${formatMoney(income.totalAmount)}` })
      // La hoja llama a onClose al terminar, y eso avanza la cola.
      emit(FINANCE_UPDATED_EVENT)
    } catch (error) {
      notify.error("No se pudo confirmar el ingreso", { description: error instanceof Error ? error.message : undefined })
      throw error
    }
  }

  // Cuando se acaba la cola, se deja pasar al siguiente aviso (cobros de suscripciones)
  const handleClose = () => {
    setQueue((list) => list.slice(1))
    if (queue.length <= 1) markIncomesPromptDone()
  }

  return <ReceiveIncomeSheet income={current} onConfirm={handleConfirm} onClose={handleClose} />
}

export default DueIncomePrompt
