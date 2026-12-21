import { useState } from "react"
import { Image, StyleSheet, View } from "react-native"
import { assetUrl } from "../Utils/Api"
import { colors } from "../theme"
import Icon from "./Icon"

type Props = { url?: string | null; size: number; iconSize?: number }

// Foto de perfil dentro de un círculo. Sin foto (o si no carga) muestra el ícono de usuario de siempre.
const Avatar = ({ url, size, iconSize = Math.round(size * 0.5) }: Props) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showPhoto = !!url && failedUrl !== url

  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      {showPhoto ? (
        <Image
          source={{ uri: assetUrl(url) as string }}
          onError={() => setFailedUrl(url ?? null)}
          style={{ width: size, height: size }}
        />
      ) : (
        <Icon name="user" size={iconSize} color={colors.textMuted} />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  circle: { overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: colors.glassFill },
})

export default Avatar
