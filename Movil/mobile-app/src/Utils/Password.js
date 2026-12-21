// La única regla de contraseña de la app: entre 6 y 100 caracteres. Es la misma al registrarse, al iniciar sesión
// y al cambiarla desde el perfil, en la web y en el móvil, y es la misma que aplica el servidor.
export const PASSWORD_MIN = 6
export const PASSWORD_MAX = 100

export const PASSWORD_RULE_TEXT = `La contraseña debe tener entre ${PASSWORD_MIN} y ${PASSWORD_MAX} caracteres.`

export const isValidPassword = (password) =>
    typeof password === "string" && password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX
