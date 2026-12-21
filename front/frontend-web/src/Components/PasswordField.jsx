import { useState } from "react"
import Field from "./Field"
import Icon from "./Icon"

// Campo de contraseña con botón para mostrar u ocultar lo escrito.
const PasswordField = (props) => {
  const [visible, setVisible] = useState(false)

  return (
    <Field
      icon="lock"
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-white/50 transition-colors hover:text-white"
        >
          <Icon name={visible ? "eyeOff" : "eye"} className="h-[1.15rem] w-[1.15rem]" />
        </button>
      }
    />
  )
}

export default PasswordField
