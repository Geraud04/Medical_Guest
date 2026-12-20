export type ToastTone = 'ok' | 'info' | 'warn' | 'danger'

export interface Toast {
  id: number
  title: string
  body?: string
  tone: ToastTone
}

let nextId = 1

/**
 * File de toasts globale (max 4, auto-dismiss 4,2 s) — pattern Plume.
 * Le useState est créé DANS la fonction : les composables qui dépendent du
 * contexte Nuxt ne doivent jamais être appelés au niveau module (erreur SSR).
 */
export function useToast() {
  const toasts = useState<Toast[]>('toasts', () => [])

  function push(title: string, body?: string, tone: ToastTone = 'ok') {
    const id = nextId++
    toasts.value = [...toasts.value.slice(-3), { id, title, body, tone }]
    if (import.meta.client) {
      setTimeout(() => dismiss(id), 4200)
    }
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
