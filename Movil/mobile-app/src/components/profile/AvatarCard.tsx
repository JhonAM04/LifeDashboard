import { LinearGradient } from "expo-linear-gradient"
import { Pressable, StyleSheet, View } from "react-native"
import { formatInstant } from "../../Utils/Format"
import { colors, fontSize, gradients } from "../../theme"
import type { Profile } from "../../types/api"
import Avatar from "../Avatar"
import GlassCard from "../GlassCard"
import Icon from "../Icon"
import Text from "../AppText"

type Props = {
  profile: Profile
  // Bloquea el botón y muestra «Subiendo...» mientras se sube la foto
  uploading: boolean
  onPress: () => void
}

const SIZE = 144

// Foto de perfil con el botón de cámara, más un resumen de la cuenta.
const AvatarCard = ({ profile, uploading, onPress }: Props) => {
  const place = [profile.city, profile.country].filter(Boolean).join(", ")

  return (
    <GlassCard padding={24}>
      <View style={styles.center}>
        <View style={styles.avatarBox}>
          <View style={styles.ring}>
            <Avatar url={profile.avatarUrl} size={SIZE} iconSize={64} />
          </View>

          {uploading && (
            <View style={styles.uploading}>
              <Text style={styles.uploadingText}>Subiendo...</Text>
            </View>
          )}

          <Pressable
            onPress={onPress}
            disabled={uploading}
            accessibilityRole="button"
            accessibilityLabel="Cambiar foto de perfil"
            style={({ pressed }) => [styles.camera, (uploading || pressed) && styles.cameraDim]}
          >
            <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cameraFill}>
              <Icon name="camera" size={20} color={colors.text} />
            </LinearGradient>
          </Pressable>
        </View>

        <Text style={styles.hint}>JPG, PNG o WEBP · se recorta en cuadrado</Text>

        <Text style={styles.name} numberOfLines={1}>
          {profile.fullName || "Sin nombre"}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {profile.email}
        </Text>

        <View style={styles.chips}>
          {profile.age != null && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{`${profile.age} años`}</Text>
            </View>
          )}
          {!!place && (
            <View style={styles.chip}>
              <Icon name="pin" size={13} color={colors.textSecondary} />
              <Text style={styles.chipText}>{place}</Text>
            </View>
          )}
          <View style={styles.chip}>
            <Text style={styles.chipText}>{`Miembro desde ${formatInstant(profile.createdAt)}`}</Text>
          </View>
        </View>
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: "center" },
  avatarBox: { width: SIZE + 8, height: SIZE + 8 },
  ring: { width: SIZE + 8, height: SIZE + 8, borderRadius: (SIZE + 8) / 2, borderWidth: 4, borderColor: "rgba(255,255,255,0.2)", overflow: "hidden" },
  uploading: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: (SIZE + 8) / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(2,6,23,0.55)",
  },
  uploadingText: { color: colors.text, fontSize: fontSize.xs, fontWeight: "600" },
  camera: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 46,
    height: 46,
    borderRadius: 23,
    overflow: "hidden",
    borderWidth: 4,
    borderColor: "rgba(2,6,23,0.45)",
  },
  cameraDim: { opacity: 0.7 },
  cameraFill: { flex: 1, alignItems: "center", justifyContent: "center" },
  hint: { color: colors.textFaint, fontSize: fontSize.xs, marginTop: 10 },
  name: { color: colors.text, fontSize: fontSize.xl, fontWeight: "700", marginTop: 18, maxWidth: "100%" },
  email: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2, maxWidth: "100%" },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 18 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipText: { color: colors.textSecondary, fontSize: fontSize.xs },
})

export default AvatarCard
