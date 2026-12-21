import { useState } from "react"
import Field from "../Field"
import FormActions from "../FormActions"
import Sheet from "../Sheet"

type Props = {
  open: boolean
  // Debe devolver una promesa y lanzar si falla (así la hoja no se cierra)
  onSubmit: (name: string) => Promise<unknown>
  onClose: () => void
}

const CategoryForm = ({ onSubmit, onClose }: Omit<Props, "open">) => {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async () => {
    setSaving(true)
    try {
      await onSubmit(name.trim())
      onClose()
    } catch {
      // Quien llama ya avisó del error; la hoja queda abierta para reintentar.
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Field label="Nombre" icon="tag" placeholder="Ej. Transporte, Ocio, Mascotas" maxLength={40} value={name} onChangeText={setName} />
      <FormActions submitLabel={saving ? "Guardando..." : "Crear categoría"} onCancel={onClose} onSubmit={submit} disabled={!name.trim()} busy={saving} />
    </>
  )
}

const CategorySheet = ({ open, onSubmit, onClose }: Props) => (
  <Sheet open={open} onClose={onClose} title="Nueva categoría" description="Agrupa tus gastos para entenderlos mejor">
    <CategoryForm onSubmit={onSubmit} onClose={onClose} />
  </Sheet>
)

export default CategorySheet
