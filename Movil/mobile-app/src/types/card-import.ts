// Lo que devuelve la vista previa del estado de cuenta de una tarjeta de crédito (ver features/Imports en el servidor).

export type CardMovementStatus = "new" | "imported" | "payment"

export type PreviewCardMovement = {
  date: string // "YYYY-MM-DD"
  rawDescription: string
  description: string
  amount: number
  isCharge: boolean
  status: CardMovementStatus
}

export type PreviewCardInstallmentMovement = {
  purchaseDate: string
  rawDescription: string
  description: string
  price: number
  currentInstallment: number
  totalInstallments: number
  annualRatePercent: number | null
  paymentAmount: number
  status: CardMovementStatus
}

export type CardStatementPreview = {
  bank: string
  cardSuffix: string
  periodStart: string
  periodEnd: string
  creditLine: number
  usedLine: number
  warnings: string[]
  movements: PreviewCardMovement[]
  installmentMovements: PreviewCardInstallmentMovement[]
}

export type ConfirmCardImportResult = {
  creditCardId: string
  creditCardName: string
  expensesCreated: number
  installmentsCreated: number
  skipped: number
  balance: number
}
