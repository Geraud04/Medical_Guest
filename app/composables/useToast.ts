export type ToastTone = 'ok' | 'info' | 'warn' | 'danger'

export interface Toast {
  id: number
  title: string
  body?: string
  tone: ToastTone
}

const toasts = useState<Toast[]>('toasts', () => [])
let nextId = 1

/** File de toasts globale (max 4, auto-dismiss 4,2 s) — pattern Plume. */
export function useToast() {
  function push(title: string, body?: string, tone: ToastTone = 'ok') {
    const id = nextId++
    toasts.value = [...toasts.value.slice(-3), { id, title, body, tone }]
    setTimeout(() => dismiss(id), 4200)
  }

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  return {
    toasts,
    dismiss,
    ok: (title: string, body?: string) => push(title, body, 'ok'),
    info: (title: string, body?: string) => push(title, body, 'info'),
    warn: (title: string, body?: string) => push(title, body, 'warn'),
    danger: (title: string, body?: string) => push(title, body, 'danger'),
  }
}
