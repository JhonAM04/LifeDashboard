import { emit } from "../Utils/Events"

// Avisos al usuario. Los hooks compartidos llaman a esto; el componente ToastHost (montado en la raíz de la app)
// los escucha y los dibuja.
export const TOAST_EVENT = "toast:show"

export type ToastKind = "success" | "error" | "info"

export type ToastPayload = { kind: ToastKind; title: string; description?: string }

type Options = { description?: string }

const show = (kind: ToastKind, title: string, options?: Options) =>
  emit(TOAST_EVENT, { kind, title, description: options?.description } satisfies ToastPayload)

export const notify = {
  success: (title: string, options?: Options) => show("success", title, options),
  error: (title: string, options?: Options) => show("error", title, options),
  info: (title: string, options?: Options) => show("info", title, options),
}
