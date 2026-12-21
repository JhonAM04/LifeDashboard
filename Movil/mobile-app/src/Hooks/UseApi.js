import axios from "axios"
import {useCallback} from "react"
import {buildImageForm, buildStatementForm} from "../Platform/upload"
import {API_URL} from "../Utils/Api"
import {getRefreshToken, getToken} from "../Utils/Auth"
import {normalizeAppearance} from "../Utils/Appearance"
import {dateToApi} from "../Utils/Dates"
import {normalizeExpense, normalizeIncome, normalizeSubscription} from "../Utils/Finance"
import {normalizeProfile} from "../Utils/Profile"
import {adoptSession, endSession, ensureFreshToken, refreshSession} from "../Utils/Session"
import {normalizeTask} from "../Utils/Tasks"

const Endpoints = {
    Login: "/auth/login",
    Register: "/auth/register",
    SendCode: "/auth/send-code",
    VerifyCode: "/auth/verify-code",
    Logout: "/auth/logout",
    Tasks: "/tasks",
    Finance: "/finance",
    Dashboard: "/dashboard",
    Profile: "/profile",
    Feedback: "/feedback",
    Preferences: "/preferences",
    Imports: "/imports",
    Currency: "/currency",
}

const getErrorMessage = (error) => {
    if (!error.response) return "No se pudo conectar con el servidor."

    const { data, status } = error.response
    if (data?.message) return data.message
    if (data?.errors) return "Revisa los datos ingresados."
    if (status === 401) return "Tu sesión expiró. Inicia sesión de nuevo."
    return "Ocurrió un error inesperado."
}

const fail = (error) => new Error(getErrorMessage(error), { cause: error })

const sessionExpiredError = () => new Error("Tu sesión expiró. Inicia sesión de nuevo.")

const send = (config) =>
    axios({
        baseURL: API_URL,
        ...config,
        headers: { Authorization: `Bearer ${getToken()}` },
    })

// Si el JWT está por vencer se renueva antes de la petición. Sin conexión no se corta nada:
// se intenta igual con el JWT actual.
const prepareSession = async () => {
    try {
        await ensureFreshToken()
    } catch (error) {
        if (error.response) throw sessionExpiredError()
    }
}

const useApi = () => {
    const apiLogin = useCallback(async ({ email, password }) => {
        try {
            const { data } = await axios.post(`${API_URL}${Endpoints.Login}`, {
                Email: email,
                Password: password,
            })
            adoptSession(data)
            return data
        } catch (error) {
            throw fail(error)
        }
    }, [])

    // country: nombre del país; currency: moneda principal (código ISO 4217). Los dos son opcionales (sin moneda, soles).
    const apiRegister = useCallback(async ({ fullName, email, password, country, currency }) => {
        try {
            const { data } = await axios.post(`${API_URL}${Endpoints.Register}`, {
                FullName: fullName,
                Email: email,
                Password: password,
                Country: country,
                Currency: currency,
            })
            return data
        } catch (error) {
            throw fail(error)
        }
    }, [])

    const apiSendVerificationCode = useCallback(async (email) => {
        try {
            return (await axios.post(`${API_URL}${Endpoints.SendCode}`, { Email: email })).data
        } catch (error) {
            throw fail(error)
        }
    }, [])

    const apiVerifyEmailCode = useCallback(async ({ email, code }) => {
        try {
            const { data } = await axios.post(`${API_URL}${Endpoints.VerifyCode}`, { Email: email, Code: code })
            adoptSession(data)
            return data
        } catch (error) {
            throw fail(error)
        }
    }, [])

    // Cierra la sesión al instante y avisa al servidor para que el refresh token no pueda volver a usarse.
    const apiLogout = useCallback(() => {
        const refreshToken = getRefreshToken()
        endSession("logout")
        if (refreshToken) {
            axios.post(`${API_URL}${Endpoints.Logout}`, { RefreshToken: refreshToken }).catch(() => {})
        }
    }, [])

    // Peticiones autenticadas: renuevan el JWT si hace falta y, si aun así el servidor lo rechaza (401),
    // renuevan la sesión y repiten la petición una vez. Si la sesión no se puede renovar, termina.
    const request = useCallback(async (config) => {
        await prepareSession()

        try {
            return (await send(config)).data
        } catch (error) {
            if (error.response?.status !== 401) throw fail(error)

            if (!getRefreshToken()) {
                endSession("expired")
                throw sessionExpiredError()
            }

            try {
                await refreshSession()
            } catch (refreshError) {
                throw refreshError.response ? sessionExpiredError() : fail(refreshError)
            }

            try {
                return (await send(config)).data
            } catch (retryError) {
                if (retryError.response?.status === 401) {
                    endSession("expired")
                    throw sessionExpiredError()
                }
                throw fail(retryError)
            }
        }
    }, [])

    const apiGetTasks = useCallback(async () => {
        const tasks = await request({ method: "get", url: Endpoints.Tasks })
        return tasks.map(normalizeTask)
    }, [request])

    const apiCreateTask = useCallback(async ({ title, description, priority, dueDate }) => {
        const task = await request({
            method: "post",
            url: Endpoints.Tasks,
            data: {
                Title: title,
                Description: description,
                Priority: priority,
                DueDate: dateToApi(dueDate),
            },
        })
        return normalizeTask(task)
    }, [request])

    const apiUpdateTask = useCallback(async (id, { title, description, priority, dueDate, isCompleted }) => {
        const task = await request({
            method: "put",
            url: `${Endpoints.Tasks}/${id}`,
            data: {
                Title: title,
                Description: description,
                IsCompleted: isCompleted,
                Priority: priority,
                DueDate: dateToApi(dueDate),
            },
        })
        return normalizeTask(task)
    }, [request])

    const apiDeleteTask = useCallback((id) => request({ method: "delete", url: `${Endpoints.Tasks}/${id}` }), [request])

    // --- Perfil ---

    const apiGetProfile = useCallback(async () => {
        const profile = await request({ method: "get", url: Endpoints.Profile })
        return normalizeProfile(profile)
    }, [request])

    const apiUpdateProfile = useCallback(async ({ fullName, birthDate, country, city }) => {
        const profile = await request({
            method: "put",
            url: Endpoints.Profile,
            data: { FullName: fullName, BirthDate: dateToApi(birthDate), Country: country, City: city },
        })
        return normalizeProfile(profile)
    }, [request])

    // --- Preferencias de apariencia (se guardan en la cuenta: la misma web y móvil) ---

    const apiGetPreferences = useCallback(async () => normalizeAppearance(await request({ method: "get", url: Endpoints.Preferences })), [request])

    const apiUpdatePreferences = useCallback(
        async (appearance) =>
            normalizeAppearance(
                await request({
                    method: "put",
                    url: Endpoints.Preferences,
                    data: {
                        Background: appearance.background,
                        TextSize: appearance.textSize,
                        TextColor: appearance.textColor,
                        FontFamily: appearance.fontFamily,
                        PerformanceMode: appearance.performanceMode,
                    },
                }),
            ),
        [request],
    )

    // Comprueba la contraseña actual sin cambiar nada. Lanza si es incorrecta.
    const apiVerifyPassword = useCallback(
        (password) => request({ method: "post", url: `${Endpoints.Profile}/verify-password`, data: { Password: password } }),
        [request],
    )

    // El servidor cierra las demás sesiones y entrega credenciales nuevas para este dispositivo.
    const apiChangePassword = useCallback(async ({ currentPassword, newPassword }) => {
        const data = await request({
            method: "put",
            url: `${Endpoints.Profile}/change-password`,
            data: { CurrentPassword: currentPassword, NewPassword: newPassword },
        })
        if (data?.token) adoptSession(data)
        return data
    }, [request])

    // Sube la foto (archivo o blob de imagen). Devuelve la ruta relativa que guardó el servidor.
    const apiUploadAvatar = useCallback(async (image) => {
        const { avatarUrl } = await request({
            method: "post",
            url: `${Endpoints.Profile}/upload-avatar`,
            data: await buildImageForm(image),
        })
        return avatarUrl
    }, [request])

    // --- Reportes de problemas y mejoras ---

    // Manda el reporte al servidor, que lo guarda y lo envía por correo. platform: "web" | "android" | "ios".
    const apiSendFeedback = useCallback(async ({ name, age, gender, subject, message, platform, appVersion }) => {
        const data = await request({
            method: "post",
            url: Endpoints.Feedback,
            data: {
                Name: name,
                Age: age,
                Gender: gender,
                Subject: subject,
                Message: message,
                Platform: platform,
                AppVersion: appVersion,
            },
        })
        return data
    }, [request])

    // --- Bancos (los crea cada usuario, como las categorías) ---

    const apiGetBanks = useCallback(() => request({ method: "get", url: `${Endpoints.Finance}/banks` }), [request])

    const apiCreateBank = useCallback(
        ({ name }) => request({ method: "post", url: `${Endpoints.Finance}/banks`, data: { Name: name } }),
        [request],
    )

    // --- Tarjetas de crédito (las crea cada usuario, como los bancos) ---

    const apiGetCreditCards = useCallback(() => request({ method: "get", url: `${Endpoints.Finance}/credit-cards` }), [request])

    const apiCreateCreditCard = useCallback(
        ({ name, creditLine, closingDay, dueDay, bankId, currency = /** @type {string | null | undefined} */ (null) }) =>
            request({
                method: "post",
                url: `${Endpoints.Finance}/credit-cards`,
                data: { Name: name, CreditLine: creditLine, ClosingDay: closingDay, DueDay: dueDay, BankId: bankId, Currency: currency },
            }),
        [request],
    )

    const apiUpdateCreditCard = useCallback(
        (id, { name, creditLine, closingDay, dueDay, bankId }) =>
            request({
                method: "put",
                url: `${Endpoints.Finance}/credit-cards/${id}`,
                data: { Name: name, CreditLine: creditLine, ClosingDay: closingDay, DueDay: dueDay, BankId: bankId },
            }),
        [request],
    )

    const apiDeleteCreditCard = useCallback(
        (id) => request({ method: "delete", url: `${Endpoints.Finance}/credit-cards/${id}` }),
        [request],
    )

    // Paga la tarjeta (todo o un monto parcial, ej. el mínimo que indique el banco) desde el saldo disponible o el ahorro
    const apiPayCreditCard = useCallback(
        (id, { amount, fromSavings = false }) =>
            request({ method: "post", url: `${Endpoints.Finance}/credit-cards/${id}/pay`, data: { Amount: amount, FromSavings: fromSavings } }),
        [request],
    )

    // --- Importar el estado de cuenta de un banco ---

    // Lee el PDF y devuelve los movimientos que trae, comparados con lo que el usuario ya tiene. No guarda nada.
    // Si el PDF tiene contraseña falla con code "password_required" (ver errorCode en Utils/Import.js).
    const apiPreviewStatement = useCallback(
        async ({ file, password }) =>
            request({ method: "post", url: `${Endpoints.Imports}/statement/preview`, data: await buildStatementForm(file, password) }),
        [request],
    )

    // Guarda lo que el usuario eligió importar (ver buildImportRequest en Utils/Import.js).
    const apiConfirmStatementImport = useCallback(
        (payload) => request({ method: "post", url: `${Endpoints.Imports}/statement/confirm`, data: payload }),
        [request],
    )

    // --- Importar el estado de cuenta de una tarjeta de crédito ---

    // Lee el PDF y devuelve los movimientos de la tarjeta (compras, comisiones y pagos), comparados con lo ya importado.
    const apiPreviewCardStatement = useCallback(
        async ({ file, password }) =>
            request({ method: "post", url: `${Endpoints.Imports}/card-statement/preview`, data: await buildStatementForm(file, password) }),
        [request],
    )

    // Guarda lo que el usuario eligió importar, asociado a la tarjeta elegida (ver buildCardImportRequest en Utils/CardImport.js).
    const apiConfirmCardStatementImport = useCallback(
        (payload) => request({ method: "post", url: `${Endpoints.Imports}/card-statement/confirm`, data: payload }),
        [request],
    )

    // --- Dashboard (solo lectura) ---

    // section: summary | spending-pace | expenses-by-category | income-vs-expenses | savings-trend | tasks-by-month | tasks-status
    // params: { today: "YYYY-MM-DD", months?, month?, year? }
    const apiGetDashboard = useCallback(
        (section, params) => request({ method: "get", url: `${Endpoints.Dashboard}/${section}`, params }),
        [request],
    )

    // --- Finanzas ---

    const apiGetWallet = useCallback(() => request({ method: "get", url: `${Endpoints.Finance}/wallet` }), [request])

    // Mueve dinero entre ahorro y saldo disponible. Devuelve la billetera actualizada.
    const apiTransferFunds = useCallback(
        ({ amount, moveToSpendable }) =>
            request({
                method: "post",
                url: `${Endpoints.Finance}/wallet/transfer`,
                data: { Amount: amount, MoveToSpendable: moveToSpendable },
            }),
        [request],
    )

    // Fija a mano el saldo de ahorro (no toca el disponible). Devuelve la billetera actualizada.
    const apiSetSavings = useCallback(
        (savingsBalance) =>
            request({
                method: "put",
                url: `${Endpoints.Finance}/wallet/savings`,
                data: { SavingsBalance: savingsBalance },
            }),
        [request],
    )

    const apiGetIncomes = useCallback(async () => {
        const incomes = await request({ method: "get", url: `${Endpoints.Finance}/incomes` })
        return incomes.map(normalizeIncome)
    }, [request])

    // currency: moneda en la que se escribió totalAmount (null = la principal); exchangeRate: el cambio a la moneda principal que el usuario
    // escribió (null = el de hoy). El servidor guarda el monto ya convertido junto con el original.
    const apiCreateIncome = useCallback(async ({ description, totalAmount, savingsPercentage, incomeDate, isReceived, bankId, currency = /** @type {string | null | undefined} */ (null), exchangeRate = /** @type {number | null | undefined} */ (null) }) => {
        const income = await request({
            method: "post",
            url: `${Endpoints.Finance}/incomes`,
            data: {
                Description: description,
                TotalAmount: totalAmount,
                SavingsPercentage: savingsPercentage,
                IncomeDate: dateToApi(incomeDate),
                IsReceived: isReceived,
                BankId: bankId,
                Currency: currency,
                ExchangeRate: exchangeRate,
            },
        })
        return normalizeIncome(income)
    }, [request])

    const apiDeleteIncome = useCallback((id) => request({ method: "delete", url: `${Endpoints.Finance}/incomes/${id}` }), [request])

    // Confirma un ingreso programado y reparte el dinero entre ahorro y saldo disponible. Si el ingreso es en otra moneda se convierte ahora,
    // con el cambio de hoy o con exchangeRate (el que escribió el usuario).
    const apiReceiveIncome = useCallback(async (id, savingsPercentage, exchangeRate = /** @type {number | null} */ (null)) => {
        const income = await request({
            method: "post",
            url: `${Endpoints.Finance}/incomes/${id}/receive`,
            data: { SavingsPercentage: savingsPercentage, ExchangeRate: exchangeRate },
        })
        return normalizeIncome(income)
    }, [request])

    const apiGetCategories = useCallback(
        () => request({ method: "get", url: `${Endpoints.Finance}/categories` }),
        [request],
    )

    const apiCreateCategory = useCallback(
        ({ name }) => request({ method: "post", url: `${Endpoints.Finance}/categories`, data: { Name: name } }),
        [request],
    )

    const apiGetExpenses = useCallback(async ({ month, year }) => {
        const expenses = await request({
            method: "get",
            url: `${Endpoints.Finance}/expenses`,
            params: { month, year },
        })
        return expenses.map(normalizeExpense)
    }, [request])

    // currency y exchangeRate: igual que en los ingresos (grossAmount se escribe en esa moneda). bankId y creditCardId son
    // mutuamente excluyentes: el gasto se paga con un banco o con una tarjeta de crédito, no con los dos.
    const apiCreateExpense = useCallback(async ({ description, grossAmount, calculateIgv, categoryId, expenseDate, bankId, creditCardId = /** @type {string | null | undefined} */ (null), currency = /** @type {string | null | undefined} */ (null), exchangeRate = /** @type {number | null | undefined} */ (null) }) => {
        const expense = await request({
            method: "post",
            url: `${Endpoints.Finance}/expenses`,
            data: {
                Description: description,
                GrossAmount: grossAmount,
                CalculateIgv: calculateIgv,
                CategoryId: categoryId,
                ExpenseDate: dateToApi(expenseDate),
                BankId: bankId,
                CreditCardId: creditCardId,
                Currency: currency,
                ExchangeRate: exchangeRate,
            },
        })
        return normalizeExpense(expense)
    }, [request])

    const apiUpdateExpense = useCallback(async (id, { description, grossAmount, calculateIgv, categoryId, expenseDate, bankId, creditCardId = /** @type {string | null | undefined} */ (null), currency = /** @type {string | null | undefined} */ (null), exchangeRate = /** @type {number | null | undefined} */ (null) }) => {
        const expense = await request({
            method: "put",
            url: `${Endpoints.Finance}/expenses/${id}`,
            data: {
                Description: description,
                GrossAmount: grossAmount,
                CalculateIgv: calculateIgv,
                CategoryId: categoryId,
                ExpenseDate: dateToApi(expenseDate),
                BankId: bankId,
                CreditCardId: creditCardId,
                Currency: currency,
                ExchangeRate: exchangeRate,
            },
        })
        return normalizeExpense(expense)
    }, [request])

    const apiDeleteExpense = useCallback(
        (id) => request({ method: "delete", url: `${Endpoints.Finance}/expenses/${id}` }),
        [request],
    )


    // --- Suscripciones (gastos que se repiten cada mes) ---

    // Pide la lista y, de paso, el servidor registra los cobros automáticos que ya vencieron.
    const apiGetSubscriptions = useCallback(async () => {
        const subscriptions = await request({ method: "get", url: `${Endpoints.Finance}/subscriptions` })
        return subscriptions.map(normalizeSubscription)
    }, [request])

    // firstDueDate: primer cobro (hoy o después); su día del mes es el de todos los cobros.
    // Para una compra a cuotas se agregan totalInstallments (cuántas son), principal (precio al contado, opcional) y
    // paidInstallments (las que ya se pagaron antes); en ese caso grossAmount es lo que vale cada cuota y firstDueDate la próxima.
    // currency: moneda de la suscripción (null = la principal); grossAmount y principal se escriben en ella y cada cobro se convierte con el cambio del día
    const apiCreateSubscription = useCallback(async ({ description, grossAmount, calculateIgv, categoryId, firstDueDate, autoCharge, totalInstallments, principal, paidInstallments, bankId, creditCardId = /** @type {string | null | undefined} */ (null), currency = /** @type {string | null | undefined} */ (null) }) => {
        const subscription = await request({
            method: "post",
            url: `${Endpoints.Finance}/subscriptions`,
            data: {
                Description: description,
                GrossAmount: grossAmount,
                CalculateIgv: calculateIgv,
                CategoryId: categoryId,
                FirstDueDate: dateToApi(firstDueDate),
                AutoCharge: autoCharge,
                TotalInstallments: totalInstallments,
                Principal: principal,
                PaidInstallments: paidInstallments,
                BankId: bankId,
                CreditCardId: creditCardId,
                Currency: currency,
            },
        })
        return normalizeSubscription(subscription)
    }, [request])

    const apiUpdateSubscription = useCallback(async (id, { description, grossAmount, calculateIgv, categoryId, nextDueDate, autoCharge, bankId, creditCardId = /** @type {string | null | undefined} */ (null) }) => {
        const subscription = await request({
            method: "put",
            url: `${Endpoints.Finance}/subscriptions/${id}`,
            data: {
                Description: description,
                GrossAmount: grossAmount,
                CalculateIgv: calculateIgv,
                CategoryId: categoryId,
                NextDueDate: dateToApi(nextDueDate),
                AutoCharge: autoCharge,
                BankId: bankId,
                CreditCardId: creditCardId,
            },
        })
        return normalizeSubscription(subscription)
    }, [request])

    // Pausa o reanuda una suscripción.
    const apiSetSubscriptionActive = useCallback(async (id, isActive) => {
        const subscription = await request({
            method: "put",
            url: `${Endpoints.Finance}/subscriptions/${id}/active`,
            data: { IsActive: isActive },
        })
        return normalizeSubscription(subscription)
    }, [request])

    // Confirma un cobro: dueDate es el cobro que se paga y paidDate, cuándo se pagó de verdad (antes o después del vencimiento).
    const apiConfirmSubscription = useCallback(async (id, { dueDate, paidDate }) => {
        const subscription = await request({
            method: "post",
            url: `${Endpoints.Finance}/subscriptions/${id}/confirm`,
            data: { DueDate: dateToApi(dueDate), PaidDate: dateToApi(paidDate) },
        })
        return normalizeSubscription(subscription)
    }, [request])

    // Salta un cobro sin registrar gasto.
    const apiSkipSubscription = useCallback(async (id, dueDate) => {
        const subscription = await request({
            method: "post",
            url: `${Endpoints.Finance}/subscriptions/${id}/skip`,
            data: { DueDate: dateToApi(dueDate) },
        })
        return normalizeSubscription(subscription)
    }, [request])

    const apiDeleteSubscription = useCallback(
        (id) => request({ method: "delete", url: `${Endpoints.Finance}/subscriptions/${id}` }),
        [request],
    )

    // --- Monedas ---

    // Los tipos de cambio de referencia: cuántas unidades de cada moneda vale 1 dólar (ver Hooks/UseExchangeRates.js)
    const apiGetRates = useCallback(() => request({ method: "get", url: `${Endpoints.Currency}/rates` }), [request])

    // La moneda principal del usuario y si todavía se puede cambiar (solo mientras no tenga movimientos)
    const apiGetMainCurrency = useCallback(() => request({ method: "get", url: `${Endpoints.Currency}/main` }), [request])

    // Cambia la moneda principal. El servidor responde con una sesión nueva (la moneda viaja dentro del token): se adopta aquí.
    const apiSetMainCurrency = useCallback(async ({ currency, country }) => {
        const session = await request({ method: "put", url: `${Endpoints.Currency}/main`, data: { Currency: currency, Country: country } })
        adoptSession(session)
        return session
    }, [request])

    return {
        apiLogin,
        apiRegister,
        apiSendVerificationCode,
        apiVerifyEmailCode,
        apiLogout,
        apiGetTasks,
        apiCreateTask,
        apiUpdateTask,
        apiDeleteTask,
        apiGetProfile,
        apiUpdateProfile,
        apiGetPreferences,
        apiUpdatePreferences,
        apiVerifyPassword,
        apiChangePassword,
        apiUploadAvatar,
        apiSendFeedback,
        apiGetBanks,
        apiCreateBank,
        apiGetCreditCards,
        apiCreateCreditCard,
        apiUpdateCreditCard,
        apiDeleteCreditCard,
        apiPayCreditCard,
        apiPreviewStatement,
        apiConfirmStatementImport,
        apiPreviewCardStatement,
        apiConfirmCardStatementImport,
        apiGetDashboard,
        apiGetRates,
        apiGetMainCurrency,
        apiSetMainCurrency,
        apiGetWallet,
        apiTransferFunds,
        apiSetSavings,
        apiGetIncomes,
        apiCreateIncome,
        apiDeleteIncome,
        apiReceiveIncome,
        apiGetCategories,
        apiCreateCategory,
        apiGetExpenses,
        apiCreateExpense,
        apiUpdateExpense,
        apiDeleteExpense,
        apiGetSubscriptions,
        apiCreateSubscription,
        apiUpdateSubscription,
        apiSetSubscriptionActive,
        apiConfirmSubscription,
        apiSkipSubscription,
        apiDeleteSubscription,
    }
}

export default useApi
