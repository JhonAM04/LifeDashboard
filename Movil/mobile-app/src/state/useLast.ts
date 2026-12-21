import { useState } from "react"

// Devuelve el último valor que no fue null/undefined. Sirve para que una hoja que se está cerrando conserve su contenido
// durante la animación de salida, aunque quien la usa ya haya puesto el dato en null.
function useLast<T>(value: T | null | undefined): T | null {
  const [last, setLast] = useState<T | null>(value ?? null)
  if (value != null && value !== last) setLast(value)
  return value ?? last
}

export default useLast
