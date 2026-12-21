import { Platform } from "react-native"

// Imagen lista para subir: la que devuelve resizeAvatar (Platform/image.ts).
export type UploadImage = { uri: string }

// PDF elegido en el selector de documentos. En el navegador (solo vista previa) viene además el File.
export type UploadPdf = { uri: string; name: string; file?: Blob }

// Cuerpo multipart para subir el PDF de un estado de cuenta (con la contraseña del PDF si la tiene).
export const buildStatementForm = async (pdf: UploadPdf, password?: string): Promise<FormData> => {
  const form = new FormData()

  if (Platform.OS === "web") {
    const blob = pdf.file ?? (await (await fetch(pdf.uri)).blob())
    form.append("file", blob, pdf.name || "estado-de-cuenta.pdf")
  } else {
    form.append("file", { uri: pdf.uri, name: pdf.name || "estado-de-cuenta.pdf", type: "application/pdf" } as unknown as Blob)
  }
  if (password) form.append("password", password)

  return form
}

// Cuerpo multipart para subir una imagen. En el teléfono React Native entiende { uri, name, type } como archivo;
// en el navegador (solo vista previa) hay que convertir la URI en un Blob.
export const buildImageForm = async (image: UploadImage): Promise<FormData> => {
  const form = new FormData()

  if (Platform.OS === "web") {
    const blob = await (await fetch(image.uri)).blob()
    form.append("file", blob, "avatar.jpg")
  } else {
    form.append("file", { uri: image.uri, name: "avatar.jpg", type: "image/jpeg" } as unknown as Blob)
  }

  return form
}
