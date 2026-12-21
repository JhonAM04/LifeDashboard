import { useEffect, useRef, useState } from "react"
import useApi from "./UseApi"

// Vida útil del código de verificación; debe coincidir con VerificationPolicy.CodeLifetimeMinutes del servidor.
export const CODE_LIFETIME_MINUTES = 15

// Mismo flujo en móvil y web. Solo verify-code puede activar la cuenta y guardar una sesión.
const useEmailVerification = () => {
    const { apiRegister, apiSendVerificationCode, apiVerifyEmailCode } = useApi()
    const [pendingEmail, setPendingEmail] = useState("")
    const [code, setCode] = useState("")
    const [codeError, setCodeError] = useState("")
    const [codeLocked, setCodeLocked] = useState(false)
    const [loading, setLoading] = useState(false)
    const [resendSeconds, setResendSeconds] = useState(0)
    const busy = useRef(false)
    const waiting = resendSeconds > 0

    useEffect(() => {
        if (!waiting) return
        const timer = setInterval(() => setResendSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
        return () => clearInterval(timer)
    }, [waiting])

    const resetVerification = () => {
        setPendingEmail("")
        setCode("")
        setCodeError("")
        setCodeLocked(false)
        // Mantener la espera evita eludirla cambiando de pestaña o editando el formulario.
    }

    const updateCode = (value) => {
        const digits = value.replace(/[^0-9]/g, "").slice(0, 6)
        if (digits === code) return
        setCode(digits)
        if (!codeLocked) setCodeError("")
    }

    const sendCode = async (credentials) => {
        if (busy.current || waiting) return false
        busy.current = true
        setLoading(true)
        try {
            const email = credentials.email.trim().toLowerCase()
            const result = pendingEmail === email
                ? await apiSendVerificationCode(email)
                : await apiRegister({ ...credentials, email, fullName: credentials.fullName.trim() })
            setPendingEmail(result.email)
            setResendSeconds(result.resendAfterSeconds)
            setCode("")
            setCodeError("")
            setCodeLocked(false)
            return true
        } catch (error) {
            const response = error.cause?.response
            // Solo la espera entre reenvíos trae resendAfterSeconds. El tope de correos por IP también es 429,
            // pero no deja usar ningún código: se avisa con el mensaje del servidor y no se toca el estado.
            if (response?.status === 429 && response.data?.resendAfterSeconds != null) {
                setResendSeconds(response.data.resendAfterSeconds)
                // El registro ya existe (p. ej. después de recargar); se puede usar el código recibido.
                setPendingEmail(credentials.email.trim().toLowerCase())
            }
            throw error
        } finally {
            busy.current = false
            setLoading(false)
        }
    }

    const canVerify = !!pendingEmail && /^[0-9]{6}$/.test(code) && !codeError && !codeLocked && !loading

    const verifyCode = async () => {
        if (!canVerify || busy.current) return null
        busy.current = true
        setLoading(true)
        try {
            return await apiVerifyEmailCode({ email: pendingEmail, code })
        } catch (error) {
            const response = error.cause?.response
            if (response?.status === 400) {
                setCodeError(response.data.message ?? "El código es incorrecto.")
                // Un código agotado/vencido exige reenvío; uno incorrecto permite corregir el input.
                setCodeLocked(response.data.attemptsRemaining === 0 || response.data.attemptsRemaining == null)
            }
            throw error
        } finally {
            busy.current = false
            setLoading(false)
        }
    }

    return { pendingEmail, code, codeError, loading, resendSeconds, canVerify, updateCode, resetVerification, sendCode, verifyCode }
}

export default useEmailVerification
