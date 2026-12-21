import { useState } from "react"
import { toast } from "sonner"
import GlassCard from "../Components/Dashboard/GlassCard"
import Icon from "../Components/Icon"
import AvatarPicker from "../Components/Profile/AvatarPicker"
import ChangePasswordModal from "../Components/Profile/ChangePasswordModal"
import ProfileForm from "../Components/Profile/ProfileForm"
import useApi from "../Hooks/UseApi"
import useProfile from "../Hooks/UseProfile"
import { resizeAvatar } from "../Platform/image"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

const Skeleton = () => (
  <div className="grid gap-5 lg:grid-cols-12" aria-busy="true">
    <div className="h-96 animate-pulse rounded-3xl border border-white/10 bg-white/10 lg:col-span-4" />
    <div className="h-96 animate-pulse rounded-3xl border border-white/10 bg-white/10 lg:col-span-8" />
  </div>
)

const ProfileView = () => {
  const { apiUpdateProfile, apiVerifyPassword, apiChangePassword, apiUploadAvatar } = useApi()
  const { profile, loading, setProfile, reload } = useProfile()

  const [uploading, setUploading] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)

  const handleSave = async (values) => {
    try {
      setProfile(await apiUpdateProfile(values))
      toast.success("Perfil actualizado")
    } catch (error) {
      toast.error("No se pudo guardar el perfil", { description: error.message })
      throw error
    }
  }

  const handlePickAvatar = async (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Formato no permitido", { description: "Usa una imagen JPG, PNG o WEBP." })
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("La imagen es demasiado pesada", { description: "El máximo es 8 MB." })
      return
    }

    setUploading(true)
    try {
      const avatarUrl = await apiUploadAvatar(await resizeAvatar(file))
      setProfile({ ...profile, avatarUrl })
      toast.success("Foto actualizada")
    } catch (error) {
      toast.error("No se pudo actualizar la foto", { description: error.message })
    } finally {
      setUploading(false)
    }
  }

  // La contraseña actual incorrecta se muestra bajo el campo, por eso aquí no hay toast.
  const handleVerifyPassword = async (password) => {
    await apiVerifyPassword(password)
  }

  const handleChangePassword = async (values) => {
    try {
      await apiChangePassword(values)
      toast.success("Contraseña actualizada", { description: "Ya puedes usar la nueva la próxima vez que inicies sesión." })
    } catch (error) {
      toast.error("No se pudo cambiar la contraseña", { description: error.message })
      throw error
    }
  }

  return (
    <div className="space-y-6">
      <header className="animate-rise motion-reduce:animate-none">
        <p className="text-sm text-white/55">Tu cuenta</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Perfil</h1>
      </header>

      {loading ? (
        <Skeleton />
      ) : !profile ? (
        <GlassCard className="p-6">
          <p className="text-sm text-white/70">No se pudo cargar tu perfil.</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            Reintentar
          </button>
        </GlassCard>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <AvatarPicker
            profile={profile}
            uploading={uploading}
            onPick={handlePickAvatar}
            className="lg:col-span-4"
            delay={60}
          />

          <div className="space-y-5 lg:col-span-8">
            <ProfileForm profile={profile} onSave={handleSave} delay={120} />

            <GlassCard className="p-5 sm:p-6" delay={180}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white/75">
                    <Icon name="lock" className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">Contraseña</h3>
                    <p className="mt-0.5 text-sm text-white/55">Cámbiala cuando quieras; te pediremos la actual.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordOpen(true)}
                  className="cursor-pointer rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  Cambiar contraseña
                </button>
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      <ChangePasswordModal
        open={passwordOpen}
        onVerify={handleVerifyPassword}
        onSubmit={handleChangePassword}
        onClose={() => setPasswordOpen(false)}
      />
    </div>
  )
}

export default ProfileView
