import { useState } from "react"
import { StyleSheet, View } from "react-native"
import { todayString } from "../../Utils/Dates"
import { colors, fontSize } from "../../theme"
import type { Profile } from "../../types/api"
import Button from "../Button"
import DateField from "../DateField"
import Field from "../Field"
import GlassCard from "../GlassCard"
import Text from "../AppText"

export type ProfileValues = { fullName: string; birthDate: string | null; country: string | null; city: string | null }

type Props = {
  profile: Profile
  // Debe devolver una promesa y lanzar si falla (el formulario conserva lo escrito)
  onSave: (values: ProfileValues) => Promise<void>
}

const toForm = (profile: Profile) => ({
  fullName: profile.fullName ?? "",
  birthDate: profile.birthDate ?? "",
  country: profile.country ?? "",
  city: profile.city ?? "",
})

// Datos personales editables. El correo se muestra pero no se puede cambiar.
const ProfileFormCard = ({ profile, onSave }: Props) => {
  const [form, setForm] = useState(() => toForm(profile))
  const [saving, setSaving] = useState(false)

  const original = toForm(profile)
  const dirty = (Object.keys(original) as (keyof typeof original)[]).some((key) => form[key].trim() !== original[key])
  const canSave = dirty && !saving && form.fullName.trim() !== ""

  const set = <K extends keyof typeof form>(key: K, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const save = async () => {
    setSaving(true)
    try {
      await onSave({
        fullName: form.fullName.trim(),
        birthDate: form.birthDate || null,
        country: form.country.trim() || null,
        city: form.city.trim() || null,
      })
    } catch {
      // Quien llama ya avisó del error; el formulario conserva lo escrito.
    } finally {
      setSaving(false)
    }
  }

  return (
    <GlassCard padding={20}>
      <Text style={styles.title}>Datos personales</Text>
      <Text style={styles.subtitle}>Esta información es solo tuya.</Text>

      <View style={styles.form}>
        <Field label="Nombre completo" icon="user" autoComplete="name" maxLength={80} value={form.fullName} onChangeText={(v) => set("fullName", v)} />

        <Field label="Correo electrónico" hint="No se puede cambiar" icon="mail" value={profile.email} editable={false} disabledLook />

        <DateField label="Fecha de nacimiento" hint="Opcional" value={form.birthDate} onChange={(v) => set("birthDate", v)} placeholder="Sin fecha" clearable max={todayString()} />

        <Field label="País" hint="Opcional" icon="globe" maxLength={60} placeholder="Ej. Perú" value={form.country} onChangeText={(v) => set("country", v)} />
        <Field label="Ciudad" hint="Opcional" icon="pin" maxLength={60} placeholder="Ej. Lima" value={form.city} onChangeText={(v) => set("city", v)} />

        <View style={styles.actions}>
          {dirty && <Button title="Descartar" variant="ghost" onPress={() => setForm(toForm(profile))} disabled={saving} style={styles.action} />}
          <Button title={saving ? "Guardando..." : "Guardar cambios"} onPress={save} disabled={!canSave} style={styles.action} />
        </View>
      </View>
    </GlassCard>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: "700" },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2 },
  form: { gap: 16, marginTop: 18 },
  actions: { flexDirection: "row", gap: 12, paddingTop: 4 },
  action: { flex: 1 },
})

export default ProfileFormCard
