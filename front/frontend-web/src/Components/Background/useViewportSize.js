import { useEffect, useState } from "react"

const read = () => ({ width: window.innerWidth, height: window.innerHeight })

// Tamaño de la ventana (las figuras del fondo se generan para él). Al cambiarlo de tamaño espera un momento antes de rehacerlas.
const useViewportSize = () => {
  const [size, setSize] = useState(read)

  useEffect(() => {
    let timer
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => setSize(read()), 150)
    }
    window.addEventListener("resize", onResize)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  return size
}

export default useViewportSize
