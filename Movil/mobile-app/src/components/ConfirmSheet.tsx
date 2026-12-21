import { StyleSheet, View } from "react-native"
import { colors, fontSize } from "../theme"
import Button from "./Button"
import Icon from "./Icon"
import Sheet from "./Sheet"
import Text from "./AppText"

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  // Agrega el aviso de que la acción no se podrá deshacer
  irreversible?: boolean
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}

// Confirmación de una acción destructiva (eliminar). Mientras trabaja no se puede cerrar ni repetir.
const ConfirmSheet = ({ open, title, message, confirmLabel = "Eliminar", irreversible = false, loading = false, onConfirm, onClose }: Props) => (
  <Sheet open={open} onClose={loading ? () => undefined : onClose} title={title}>
    <Text style={styles.message}>{message}</Text>
    {irreversible && (
      <View style={styles.warning} accessibilityRole="alert">
        <Icon name="alert" size={18} color={colors.roseSoft} />
        <Text style={styles.warningText}>Esta acción no se puede deshacer.</Text>
      </View>
    )}
    <View style={styles.actions}>
      <Button title="Cancelar" variant="ghost" onPress={onClose} disabled={loading} style={styles.action} />
      <Button title={loading ? "Eliminando..." : confirmLabel} variant="danger" onPress={onConfirm} disabled={loading} style={styles.action} />
    </View>
  </Sheet>
)

const styles = StyleSheet.create({
  message: { color: colors.textSecondary, fontSize: fontSize.md, lineHeight: 22 },
  warning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(253,164,175,0.3)",
    backgroundColor: "rgba(244,63,94,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  warningText: { flex: 1, color: colors.roseSoft, fontSize: fontSize.sm, fontWeight: "600", lineHeight: 19 },
  actions: { flexDirection: "row", gap: 12 },
  action: { flex: 1 },
})

export default ConfirmSheet
