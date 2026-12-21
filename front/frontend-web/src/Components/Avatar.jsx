import { useState } from "react"
import { assetUrl } from "../Utils/Api"
import Icon from "./Icon"

// Foto de perfil dentro de un contenedor circular que define el tamaño.
// Sin foto (o si no carga) muestra el ícono de usuario de siempre.
const Avatar = ({ url, name, iconClassName = "h-5.5 w-5.5" }) => {
  const [failedUrl, setFailedUrl] = useState(null)

  if (!url || failedUrl === url) return <Icon name="user" className={iconClassName} />

  return (
    <img
      src={assetUrl(url)}
      alt={name ? `Foto de ${name}` : "Foto de perfil"}
      onError={() => setFailedUrl(url)}
      draggable={false}
      className="h-full w-full rounded-full object-cover"
    />
  )
}

export default Avatar
