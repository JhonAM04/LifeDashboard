import { toast } from "sonner"

// Avisos al usuario. Los hooks compartidos usan esto en lugar de importar la librería de toasts directamente.
export const notify = {
    success: (title, options) => toast.success(title, options),
    error: (title, options) => toast.error(title, options),
    info: (title, options) => toast.info(title, options),
}
