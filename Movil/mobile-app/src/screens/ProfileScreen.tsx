import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { NativeStackScreenProps } from "@react-navigation/native-stack"
import * as ImagePicker from "expo-image-picker"
import Button from "../components/Button"
import ConfirmSheet from "../components/ConfirmSheet"
import GlassCard from "../components/GlassCard"
import Icon from "../components/Icon"
import AvatarCard from "../components/profile/AvatarCard"
import ChangePasswordSheet from "../components/profile/ChangePasswordSheet"
import ProfileFormCard, { ProfileValues } from "../components/profile/ProfileFormCard"
import Screen from "../components/Screen"
import SettingsRow from "../components/SettingsRow"
import Skeleton from "../components/Skeleton"
import useApi from "../Hooks/UseApi"
import type { ProfileStackParamList } from "../navigation/ProfileStack"
import { notify } from "../Platform/notify"
import { resizeAvatar } from "../Platform/image"
import useProfileState from "../state/useProfileState"
import { colors, fontSize } from "../theme"
import Text from "../components/AppText"

const MAX_IMAGE_BYTES = 8 * 1024 * 1024

const messageOf = (error: unknown) => (error instanceof Error ? error.message : undefined)

type Props = NativeStackScreenProps<ProfileStackParamList, "ProfileHome">

const ProfileScreen = ({ navigation }: Props) => {
  const { apiUpdateProfile, apiVerifyPassword, apiChangePassword, apiUploadAvatar, apiLogout } = useApi()
  const { profile, loading, setProfile, reload } = useProfileState()

  const [uploading, setUploading] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)

  const handleSave = async (values: ProfileValues) => {
    try {
      setProfile(await apiUpdateProfile(values))
      notify.success("Perfil actualizado")
    } catch (error) {
      notify.error("No se pudo guardar el perfil", { description: messageOf(error) })
      throw error
    }
  }

  // Abre la galería (el sistema recorta en cuadrado), reduce la foto y la sube.
  const handlePickAvatar = async () => {
    if (!profile) return

    let picked: ImagePicker.ImagePickerAsset
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 })
      if (result.canceled || !result.assets[0]) return
      picked = result.assets[0]
    } catch (error) {
      notify.error("No se pudo abrir la galería", { description: messageOf(error) })
      return
    }

    if (picked.mimeType && !picked.mimeType.startsWith("image/")) {
      notify.error("Formato no permitido", { description: "Usa una imagen JPG, PNG o WEBP." })
      return
    }
    if (picked.fileSize && picked.fileSize > MAX_IMAGE_BYTES) {
      notify.error("La imagen es demasiado pesada", { description: "El máximo es 8 MB." })
      return
    }

    setUploading(true)
    try {
      const avatarUrl = await apiUploadAvatar(await resizeAvatar(picked))
      setProfile({ ...profile, avatarUrl })
      notify.success("Foto actualizada")
    } catch (error) {
      notify.error("No se pudo actualizar la foto", { description: messageOf(error) })
    } finally {
      setUploading(false)
    }
  }

  // La contraseña actual incorrecta se muestra bajo el campo, por eso aquí no hay aviso.
  const handleVerifyPassword = async (password: string) => {
    await apiVerifyPassword(password)
  }

  const handleChangePassword = async (values: { currentPassword: string; newPassword: string }) => {
    try {
      await apiChangePassword(values)
      notify.success("Contraseña actualizada", { description: "Ya puedes usar la nueva la próxima vez que inicies sesión." })
    } catch (error) {
      notify.error("No se pudo cambiar la contraseña", { description: messageOf(error) })
      throw error
    }
  }

  return (
    <Screen>
      <View>
        <Text style={styles.eyebrow}>Tu cuenta</Text>
        <Text style={styles.title}>Perfil</Text>
      </View>

      {loading ? (
        <>
          <Skeleton height={380} />
          <Skeleton height={420} />
        </>
      ) : !profile ? (
        <GlassCard padding={22}>
          <Text style={styles.cardText}>No se pudo cargar tu perfil.</Text>
          <Button title="Reintentar" variant="ghost" compact onPress={reload} style={styles.retry} />
        </GlassCard>
      ) : (
        <>
          <AvatarCard profile={profile} uploading={uploading} onPress={handlePickAvatar} />

          <ProfileFormCard profile={profile} onSave={handleSave} />

          <GlassCard padding={20}>
            <View style={styles.passwordRow}>
              <View style={styles.passwordIcon}>
                <Icon name="lock" size={20} color={colors.textSecondary} />
              </View>
              <View style={styles.passwordTexts}>
                <Text style={styles.cardTitle}>Contraseña</Text>
                <Text style={styles.cardText}>Cámbiala cuando quieras; te pediremos la actual.</Text>
              </View>
            </View>
            <Button title="Cambiar contraseña" variant="ghost" compact onPress={() => setPasswordOpen(true)} style={styles.passwordButton} />
          </GlassCard>

          <SettingsRow icon="sliders" title="Ajustes" text="Reportar un problema o sugerir una mejora." onPress={() => navigation.navigate("Settings")} />

          <Button title="Cerrar sesión" icon="logout" variant="ghost" onPress={() => setLogoutOpen(true)} />
        </>
      )}

      <ChangePasswordSheet open={passwordOpen} onVerify={handleVerifyPassword} onSubmit={handleChangePassword} onClose={() => setPasswordOpen(false)} />

      <ConfirmSheet
        open={logoutOpen}
        title="Cerrar sesión"
        message="Tendrás que iniciar sesión de nuevo para volver a entrar."
        confirmLabel="Cerrar sesión"
        onConfirm={() => {
          setLogoutOpen(false)
          apiLogout()
        }}
        onClose={() => setLogoutOpen(false)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  eyebrow: { color: colors.textMuted, fontSize: fontSize.sm },
  title: { color: colors.text, fontSize: fontSize.xxl, fontWeight: "800", letterSpacing: -0.5, marginTop: 2 },
  cardTitle: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  cardText: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2, lineHeight: 19 },
  retry: { marginTop: 14, alignSelf: "flex-start" },
  passwordRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  passwordIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
  passwordTexts: { flex: 1 },
  passwordButton: { marginTop: 16 },
})

export default ProfileScreen
