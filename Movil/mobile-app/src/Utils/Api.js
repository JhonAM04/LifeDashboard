import { API_URL } from "../Platform/config"

export { API_URL }

// Origen del servidor ("http://localhost:5259"): la API cuelga de /api, pero los archivos subidos no.
const ORIGIN = API_URL.match(/^https?:\/\/[^/]+/)?.[0] ?? ""

// Las rutas de archivos que devuelve la API (ej. "/uploads/avatars/x.jpg") viven en el servidor, no en /api.
// Se arma a mano en vez de usar new URL(): React Native no resuelve rutas relativas con URL.
export const assetUrl = (path) => {
    if (!path) return null
    if (/^https?:\/\//.test(path)) return path
    return `${ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`
}
