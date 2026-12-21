import { StyleSheet, View } from "react-native"
import Button from "./Button"

type Props = {
  cancelLabel?: string
  submitLabel: string
  onCancel: () => void
  onSubmit: () => void
  // El botón principal no se puede usar
  disabled?: boolean
  // Se está guardando: también se bloquea cancelar
  busy?: boolean
}

// Pie de los formularios en hojas: cancelar a la izquierda y la acción principal a la derecha.
const FormActions = ({ cancelLabel = "Cancelar", submitLabel, onCancel, onSubmit, disabled = false, busy = false }: Props) => (
  <View style={styles.row}>
    <Button title={cancelLabel} variant="ghost" onPress={onCancel} disabled={busy} style={styles.action} />
    <Button title={submitLabel} onPress={onSubmit} disabled={disabled || busy} style={styles.action} />
  </View>
)

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingTop: 4 },
  action: { flex: 1 },
})

export default FormActions
