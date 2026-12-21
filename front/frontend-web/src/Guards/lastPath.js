const LAST_PATH_KEY = "lastPath"

// Última página protegida visitada: a ella se vuelve si se intenta entrar al login estando logueado.
// Es del router web, por eso no vive en Utils.
export const getLastPath = () => sessionStorage.getItem(LAST_PATH_KEY)

export const saveLastPath = (path) => sessionStorage.setItem(LAST_PATH_KEY, path)

export const clearLastPath = () => sessionStorage.removeItem(LAST_PATH_KEY)
