import { ImageManipulator, SaveFormat } from "expo-image-manipulator"

const AVATAR_SIZE = 512

// Recorta la imagen al centro en un cuadrado, la reduce (sin agrandarla) y la devuelve como JPEG.
// Así las fotos de perfil pesan poco y se ven bien dentro de un círculo.
// El selector de fotos puede entregar width/height en 0 si el sistema no los dio: entonces se leen de la propia imagen.
export const resizeAvatar = async (image: { uri: string; width: number; height: number }) => {
  let { width, height } = image
  if (!width || !height) {
    const source = await ImageManipulator.manipulate(image.uri).renderAsync()
    width = source.width
    height = source.height
  }

  const side = Math.min(width, height)

  const context = ImageManipulator.manipulate(image.uri).crop({
    originX: (width - side) / 2,
    originY: (height - side) / 2,
    width: side,
    height: side,
  })
  if (side > AVATAR_SIZE) context.resize({ width: AVATAR_SIZE, height: AVATAR_SIZE })

  const rendered = await context.renderAsync()
  return rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 })
}
