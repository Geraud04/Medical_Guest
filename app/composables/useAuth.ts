import type { FetchOptions } from 'ofetch'

export interface AuthUser {
  id: number
  email: string
  role: 'PATIENT' | 'MEDECIN' | 'PERSONNEL' | 'ADMIN'
  firstName: string
  lastName: string
  totpEnabled: boolean
}

/** État d'authentification global (client) — le serveur reste l'autorité. */
export function useAuth() {
  const user = useState<AuthUser | null>('auth_user', () => null)
  const loaded = useState<boolean>('auth_loaded', () => false)

  async function load() {
    try {
      const data = await $fetch<{ user: AuthUser | null }>('/api/auth/me')
      user.value = data.user
    } catch {
      user.value = null
    } finally {
      loaded.value = true
    }
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    user.value = null
    await navigateTo('/connexion')
  }

  return { user, loaded, load, logout }
}

/** Requête authentifiée : ajoute le jeton CSRF (double soumission) sur toute mutation. */
export async function api<T>(path: string, options: FetchOptions<'json'> = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers as HeadersInit)
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = document.cookie
      .split('; ')
      .find((c) => c.startsWith('mg_csrf='))
      ?.slice('mg_csrf='.length)
    headers.set('x-mg-csrf', csrf || '')
  }
  if (options.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json')
  }
  return $fetch<T>(path, { ...options, headers })
}

/** Message d'erreur convivial depuis une erreur $fetch. */
export function errorMessage(error: unknown, fallback = 'Une erreur est survenue. Réessayez.'): string {
  const err = error as { data?: { statusMessage?: string; message?: string } }
  return err?.data?.statusMessage || err?.data?.message || fallback
}
