// Importar el estado de cuenta de una tarjeta de crédito, compartido con la app móvil: qué movimientos se marcan al
// principio, los totales de lo elegido y el cuerpo que se manda al confirmar. El servidor (features/Imports) lee el PDF y
// decide qué es duplicado. Es un flujo aparte del de cuentas (Utils/Import.js): acá no hay saldo corrido que cuadrar, hay
// línea de crédito, las compras pueden venir en cuotas, y todo se asocia a una tarjeta de crédito elegida o creada en el momento.
import { formatMoney } from "./Format"

export const IMPORT_CARD_CURRENCY = "PEN"
export const importCardCurrencyText = (currency) =>
    `Por ahora los estados de cuenta de tarjeta solo se pueden importar si tu moneda principal es el sol (PEN). La tuya es ${currency}.`

// Bancos de los que se puede importar el estado de cuenta de una tarjeta (se irán sumando; el servidor tiene la misma lista en CardStatementParsers)
export const SUPPORTED_CARD_BANKS = ["BBVA", "Ripley", "Interbank"]

const CARD_BANK_LIST =
    SUPPORTED_CARD_BANKS.length > 1
        ? `${SUPPORTED_CARD_BANKS.slice(0, -1).join(", ")} y ${SUPPORTED_CARD_BANKS.at(-1)}`
        : SUPPORTED_CARD_BANKS[0]

export const IMPORT_CARD_INTRO = "Descarga el estado de cuenta de tu tarjeta de crédito desde tu banca móvil e impórtalo aquí mismo."
export const IMPORT_CARD_BANKS_TEXT = `Bancos disponibles: ${CARD_BANK_LIST}. Luego iremos añadiendo más.`
export const IMPORT_CARD_SETTINGS_TEXT = `Carga los movimientos de tu tarjeta de crédito desde el PDF de tu banco (por ahora ${CARD_BANK_LIST}).`

const round2 = (value) => Math.round(value * 100) / 100

// Un cargo (compra o comisión) nuevo se marca al abrir; uno ya importado no se puede marcar; un pago realizado es solo
// informativo y nunca se marca ni se puede marcar.
export const canSelectMovement = (movement) => movement.status === "new"
export const initialMovementSelection = (movements) => movements.map((m) => canSelectMovement(m))
export const initialInstallmentSelection = (installments) => installments.map((i) => i.status === "new")
export const canSelectInstallment = (installment) => installment.status === "new"

// Cuántos movimientos y cuánto dinero hay entre los elegidos (compras/comisiones + cuotas)
export const cardSelectionSummary = (movements, selectedMovements, installments, selectedInstallments) => {
    const chosenMovements = movements.filter((m, i) => selectedMovements[i] && canSelectMovement(m))
    const chosenInstallments = installments.filter((it, i) => selectedInstallments[i] && canSelectInstallment(it))
    const total = round2(
        chosenMovements.reduce((sum, m) => sum + m.amount, 0) + chosenInstallments.reduce((sum, it) => sum + it.paymentAmount, 0),
    )
    return { count: chosenMovements.length + chosenInstallments.length, total }
}

export const missingMovementCategories = (movements, selected, categoryIds) =>
    movements.filter((m, i) => selected[i] && canSelectMovement(m) && !categoryIds[i]).length

export const missingInstallmentCategories = (installments, selected, categoryIds) =>
    installments.filter((it, i) => selected[i] && canSelectInstallment(it) && !categoryIds[i]).length

// Cuerpo de la confirmación. cardId es la tarjeta ya elegida o recién creada (siempre hace falta una).
export const buildCardImportRequest = (preview, cardId, selectedMovements, movementCategoryIds, selectedInstallments, installmentCategoryIds) => ({
    Bank: preview.bank,
    CardSuffix: preview.cardSuffix,
    PeriodEnd: preview.periodEnd,
    UsedLine: preview.usedLine,
    CreditCardId: cardId,
    NewCreditCard: null,
    Items: preview.movements
        .map((m, i) => ({ m, i }))
        .filter(({ m, i }) => selectedMovements[i] && canSelectMovement(m))
        .map(({ m, i }) => ({
            Date: m.date,
            RawDescription: m.rawDescription,
            Description: m.description,
            Amount: m.amount,
            CategoryId: movementCategoryIds[i],
        })),
    InstallmentItems: preview.installmentMovements
        .map((it, i) => ({ it, i }))
        .filter(({ it, i }) => selectedInstallments[i] && canSelectInstallment(it))
        .map(({ it, i }) => ({
            PurchaseDate: it.purchaseDate,
            RawDescription: it.rawDescription,
            Description: it.description,
            Price: it.price,
            CurrentInstallment: it.currentInstallment,
            TotalInstallments: it.totalInstallments,
            AnnualRatePercent: it.annualRatePercent,
            PaymentAmount: it.paymentAmount,
            CategoryId: installmentCategoryIds[i],
        })),
})

export const errorCode = (error) => error?.cause?.response?.data?.code ?? null

export const formatUsedLine = (preview) => `${formatMoney(preview.usedLine)} de ${formatMoney(preview.creditLine)}`
