// Copia a esta app la lógica compartida con la web (Utils, Hooks y Context) para que no se desfasen.
// La fuente de verdad es front/frontend-web/src: no se edita aquí, se edita allá y se vuelve a correr:
//   npm run sync:shared
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const webSrc = join(root, "..", "..", "front", "frontend-web", "src")
const mobileSrc = join(root, "src")

const SHARED = [
  "Utils/Api.js",
  "Utils/Appearance.js",
  "Utils/AppearanceStore.js",
  "Utils/Auth.js",
  "Utils/Budget.js",
  "Utils/Calendar.js",
  "Utils/CardImport.js",
  "Utils/Countries.js",
  "Utils/CreditCardInsights.js",
  "Utils/Currencies.js",
  "Utils/CurrencyStore.js",
  "Utils/Dashboard.js",
  "Utils/Dates.js",
  "Utils/Events.js",
  "Utils/Feedback.js",
  "Utils/Finance.js",
  "Utils/Import.js",
  "Utils/Installments.js",
  "Utils/Format.js",
  "Utils/Password.js",
  "Utils/Profile.js",
  "Utils/Prompts.js",
  "Utils/Rates.js",
  "Utils/Scenes.js",
  "Utils/Session.js",
  "Utils/Tasks.js",
  "Hooks/UseApi.js",
  "Hooks/UseAppearance.js",
  "Hooks/UseBankBreakdown.js",
  "Hooks/UseBudget.js",
  "Hooks/UseCalendar.js",
  "Hooks/UseCurrency.js",
  "Hooks/UseEmailVerification.js",
  "Hooks/UseExchangeRates.js",
  "Hooks/UseMoneyField.js",
  "Hooks/UseDashboard.js",
  "Hooks/UseProfile.js",
  "Context/ProfileContext.js",
  "Context/ProfileProvider.jsx",
]

let updated = 0
for (const file of SHARED) {
  const from = join(webSrc, file)
  const to = join(mobileSrc, file)
  const same = existsSync(to) && readFileSync(from).equals(readFileSync(to))
  if (!same) {
    mkdirSync(dirname(to), { recursive: true })
    copyFileSync(from, to)
    updated++
    console.log(`  actualizado  ${file}`)
  }
}
console.log(updated === 0 ? "Todo al día." : `${updated} archivo(s) actualizados de ${SHARED.length}.`)
