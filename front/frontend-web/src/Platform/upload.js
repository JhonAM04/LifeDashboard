// Cuerpo multipart para subir el PDF de un estado de cuenta (con la contraseña del PDF si la tiene). En la web llega un File.
export const buildStatementForm = (file, password) => {
    const form = new FormData()
    form.append("file", file, file.name || "estado-de-cuenta.pdf")
    if (password) form.append("password", password)
    return form
}

// Cuerpo multipart para subir una imagen. En la web llega un Blob; en React Native llegaría { uri, name, type }.
export const buildImageForm = (image) => {
    const form = new FormData()
    form.append("file", image, "avatar.jpg")
    return form
}
