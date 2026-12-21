import { useEffect, useState } from "react"
import useApi from "../../Hooks/UseApi"
import { notify } from "../../Platform/notify"
import { emit } from "../../Utils/Events"
import { FINANCE_UPDATED_EVENT } from "../../Utils/Finance"
import { formatMoney } from "../../Utils/Format"
import { whenIncomesPromptDone } from "../../Utils/Prompts"
import type { Subscription } from "../../types/api"
import ConfirmSubscriptionSheet from "./ConfirmSubscriptionSheet"

// Vive en la raíz de la app: al abrirla, si hay suscripciones manuales cuyo cobro ya venció, pregunta una por una
// si ya se pagaron y cuándo. Las automáticas no preguntan nada: el servidor las registra solo.
// Espera a que termine el aviso de ingresos para no apilar dos hojas.
const DueSubscriptionPrompt = () => {
  const { apiGetSubscriptions, apiConfirmSubscription } = useApi()
  const [queue, setQueue] = useState<Subscription[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false

    apiGetSubscriptions()
      .then((subscriptions: Subscription[]) => {
        if (!cancelled) setQueue(subscriptions.filter((s) => s.status === "due"))
      })
      .catch(() => {
        // Es un aviso secundario: si falla, la pantalla de Finanzas igual muestra el error.
      })

    return () => {
      cancelled = true
    }
  }, [apiGetSubscriptions])

  useEffect(() => whenIncomesPromptDone(() => setReady(true)), [])

  const current = ready ? (queue[0] ?? null) : null

  const handleConfirm = async (paidDate: string) => {
    if (!current) return
    try {
      const updated: Subscription = await apiConfirmSubscription(current.id, { dueDate: current.nextDueDate, paidDate })
      notify.success("Pago registrado", { description: `${current.description} · ${formatMoney(current.grossAmount, current.currency)}` })
      // Si le quedaban más cobros atrasados, se vuelve a preguntar justo después. La hoja llama a onClose al terminar,
      // y eso quita el cobro que acaba de confirmarse.
      setQueue((list) => [list[0], ...(updated.status === "due" ? [updated] : []), ...list.slice(1)])
      emit(FINANCE_UPDATED_EVENT)
    } catch (error) {
      notify.error("No se pudo confirmar el pago", { description: error instanceof Error ? error.message : undefined })
      throw error
    }
  }

  return <ConfirmSubscriptionSheet subscription={current} onConfirm={handleConfirm} onClose={() => setQueue((list) => list.slice(1))} />
}

export default DueSubscriptionPrompt
