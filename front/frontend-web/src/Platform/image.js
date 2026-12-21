const AVATAR_SIZE = 512

// Recorta la imagen al centro en un cuadrado, la reduce (sin agrandarla) y la devuelve como JPEG.
// Así las fotos de perfil pesan poco y se ven bien dentro de un círculo.
export const resizeAvatar = (file, size = AVATAR_SIZE) =>
    new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const image = new Image()

        image.onload = () => {
            URL.revokeObjectURL(url)
            const side = Math.min(image.naturalWidth, image.naturalHeight)
            const sourceX = (image.naturalWidth - side) / 2
            const sourceY = (image.naturalHeight - side) / 2

            const canvas = document.createElement("canvas")
            canvas.width = canvas.height = Math.min(size, side)
            const ctx = canvas.getContext("2d")
            // Las transparencias de un PNG quedarían negras en JPEG: se rellenan con el color del tema.
            ctx.fillStyle = "#1c1636"
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.drawImage(image, sourceX, sourceY, side, side, 0, 0, canvas.width, canvas.height)

            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("No se pudo procesar la imagen."))),
                "image/jpeg",
                0.9,
            )
        }

        image.onerror = () => {
            URL.revokeObjectURL(url)
            reject(new Error("No se pudo leer la imagen."))
        }

        image.src = url
    })
