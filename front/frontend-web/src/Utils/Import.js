// Importar el estado de cuenta de un banco, compartido con la app móvil: qué movimientos se marcan al principio, los totales de
// lo elegido y el cuerpo que se manda al confirmar. El servidor (features/Imports) es quien lee el PDF y decide qué es duplicado.
import { formatMoney } from "./Format"
import { formatRate } from "./Rates"

// Los estados de cuenta que se leen son en soles: solo se pueden importar si esa es la moneda principal
export const IMPORT_CURRENCY = "PEN"
export const importCurrencyText = (currency) =>
    `Por ahora los estados de cuenta solo se pueden importar si tu moneda principal es el sol (PEN). La tuya es ${currency}.`

// Estado de cada movimiento al compararlo con lo que el usuario ya tiene
export const MOVEMENT_STATUS = {
    new: { label: "Nuevo", tone: "success" },
    possible: { label: "Posible duplicado", tone: "warning" },
    imported: { label: "Ya importado", tone: "muted" },
}

// Bancos de los que se puede importar el estado de cuenta (se irán sumando; el servidor tiene la misma lista en StatementParsers)
export const SUPPORTED_BANKS = ["BBVA", "BCP", "Interbank"]

// "BBVA", "BBVA y BCP", "BBVA, BCP y Interbank"
const BANK_LIST = SUPPORTED_BANKS.length > 1 ? `${SUPPORTED_BANKS.slice(0, -1).join(", ")} y ${SUPPORTED_BANKS.at(-1)}` : SUPPORTED_BANKS[0]

export const IMPORT_INTRO = "Descarga tu estado de cuenta de cualquier mes desde tu banca móvil e impórtalo aquí mismo."
export const IMPORT_BANKS_TEXT = `Bancos disponibles: ${BANK_LIST}. Luego iremos añadiendo más.`
export const IMPORT_SETTINGS_TEXT = `Carga tus movimientos de meses anteriores desde el PDF de tu banco (por ahora ${BANK_LIST}).`
export const PDF_PASSWORD_HINT = "Suele ser tu DNI o la clave que te dio el banco. Solo se usa para abrir el PDF: no se guarda."

const round2 = (value) => Math.round(value * 100) / 100

// Al abrir la revisión se marca lo nuevo; lo ya importado no se puede marcar y los posibles duplicados quedan sin marcar.
export const initialSelection = (movements) => movements.map((m) => m.status === "new")

export const canSelect = (movement) => movement.status !== "imported"

// Cuántos movimientos y cuánto dinero hay entre los elegidos
export const selectionSummary = (movements, selected) => {
    const chosen = movements.filter((m, i) => selected[i] && canSelect(m))
    const sum = (list) => round2(list.reduce((total, m) => total + m.amount, 0))
    const expenses = chosen.filter((m) => m.isDebit)
    const incomes = chosen.filter((m) => !m.isDebit)
    return {
        count: chosen.length,
        expenses: { count: expenses.length, total: sum(expenses) },
        incomes: { count: incomes.length, total: sum(incomes) },
    }
}

// Los gastos elegidos que todavía no tienen categoría (hace falta una para guardarlos)
export const missingCategories = (movements, selected, categoryIds) =>
    movements.filter((m, i) => selected[i] && canSelect(m) && m.isDebit && !categoryIds[i]).length

// Cuerpo de la confirmación. categoryIds[i] es la categoría del movimiento i (solo importa en los gastos).
export const buildImportRequest = (preview, selected, categoryIds, adjustBalance) => ({
    Bank: preview.bank,
    AccountSuffix: preview.accountSuffix,
    ClosingBalance: preview.closingBalance,
    AdjustBalance: adjustBalance,
    Items: preview.movements
        .map((m, i) => ({ m, i }))
        .filter(({ m, i }) => selected[i] && canSelect(m))
        .map(({ m, i }) => ({
            OperationDate: m.operationDate,
            ValueDate: m.valueDate,
            RawDescription: m.rawDescription,
            Description: m.description,
            Amount: m.amount,
            IsDebit: m.isDebit,
            BalanceAfter: m.balanceAfter,
            CategoryId: m.isDebit ? categoryIds[i] : null,
            OriginalCurrency: m.originalCurrency,
            OriginalAmount: m.originalAmount,
            ExchangeRate: m.exchangeRate,
        })),
})

// El código con el que el servidor identifica un error de importación ("password_required", "wrong_password", "unsupported_bank"...)
export const errorCode = (error) => error?.cause?.response?.data?.code ?? null

// "US$ 0.99 · T.C. 3.8760" para un monto en otra moneda (null si fue en la moneda principal): un gasto o un ingreso. En lo importado el
// banco ya lo convirtió a soles al cargarlo; en lo registrado en la app lo convirtió el servidor con el cambio de ese día.
export const originalAmountText = (movement) => {
    if (!movement.originalCurrency || movement.originalAmount == null) return null
    const rate = movement.exchangeRate != null ? ` · T.C. ${formatRate(movement.exchangeRate)}` : ""
    return `${formatMoney(movement.originalAmount, movement.originalCurrency)}${rate}`
}
