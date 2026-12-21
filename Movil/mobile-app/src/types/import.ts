// Lo que devuelve la vista previa de un estado de cuenta (ver features/Imports en el servidor).

export type MovementStatus = "new" | "possible" | "imported"

export type StatementMovement = {
  operationDate: string // "YYYY-MM-DD"
  valueDate: string
  rawDescription: string
  description: string
  amount: number
  isDebit: boolean
  balanceAfter: number
  balanceOk: boolean
  originalCurrency: string | null
  originalAmount: number | null
  exchangeRate: number | null
  status: MovementStatus
}

export type StatementPreview = {
  bank: string
  accountType: string
  accountSuffix: string
  periodStart: string
  periodEnd: string
  openingBalance: number
  closingBalance: number
  totalsOk: boolean
  warnings: string[]
  movements: StatementMovement[]
}

export type ImportResult = { expensesCreated: number; incomesCreated: number; skipped: number; spendableBalance: number | null }
