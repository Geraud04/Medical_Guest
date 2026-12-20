import { eq, and, gt } from 'drizzle-orm'
import { setCookie, getCookie, createError, deleteCookie, type H3Event } from 'h3'
import { useDb } from '../database/connection'
import { sessions, users, type User, USER_ROLES, type UserRole } from '../database/schema'
import { randomToken, safeEqual, sessionSecret, requestIpHash } from './crypto'

/**
 * Sessions opaque en base (révocation immédiate) + CSRF double soumission.
 * Patterns éprouvés de Carrelfolio, généralisés aux 4 rôles.
 * - Cookie de session : httpOnly, secure, SameSite=Lax.
 * - Cookie CSRF : lisible par le JS de l'app uniquement, vérifié sur toute mutation.
 * - Utilisateur rechargé depuis la base à CHAQUE requête (désactivation = déconnexion).
 */

const SESSION_COOKIE = 'mg_session'
const CSRF_COOKIE = 'mg_csrf'
const CSRF_HEADER = 'x-mg-csrf'

export const SESSION_TTL_SECONDS = {
  PATIENT: 7 * 24 * 3600,
  MEDECIN: 12 * 3600,
  PERSONNEL: 12 * 3600,
  ADMIN: 12 * 3600,
} as const satisfies Record<UserRole, number>

export interface AuthUser {
  id: number
  email: string
  role: UserRole
  firstName: string
  lastName: string
  status: string
  totpEnabled: boolean
  sessionId: string
}

function secureCookies(): boolean {
  // En développement local (http://localhost), secure=false pour que le cookie soit posé.
  return process.env.NODE_ENV === 'production'
}

export async function createSession(event: H3Event, user: Pick<User, 'id' | 'role'>): Promise<{ sessionId: string; csrfToken: string }> {
  const sessionId = randomToken(32)
  const csrfToken = randomToken(24)
  const ttl = SESSION_TTL_SECONDS[user.role as UserRole] ?? 12 * 3600
  const expiresAt = new Date(Date.now() + ttl * 1000)

  const db = useDb()
  await db.insert(sessions).values({
    id: sessionId,
    userId: user.id,
    expiresAt,
    ipHash: requestIpHash(event),
    userAgent: event.node.req.headers['user-agent']?.slice(0, 300) || null,
  })

  const base = {
    path: '/',
    sameSite: 'lax' as const,
    secure: secureCookies(),
    maxAge: ttl,
  }
  setCookie(event, SESSION_COOKIE, sessionId, { ...base, httpOnly: true })
  setCookie(event, CSRF_COOKIE, csrfToken, { ...base, httpOnly: false })

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id))
  return { sessionId, csrfToken }
}

export async function destroySession(event: H3Event): Promise<void> {
  const sessionId = getCookie(event, SESSION_COOKIE)
  if (sessionId) {
    try {
      await useDb().delete(sessions).where(eq(sessions.id, sessionId))
    } catch {
      // base indisponible : on efface quand même les cookies
    }
  }
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
  deleteCookie(event, CSRF_COOKIE, { path: '/' })
}

/** Utilisateur courant (session valide + compte actif), ou null. */
export async function getAuthUser(event: H3Event): Promise<AuthUser | null> {
  const sessionId = getCookie(event, SESSION_COOKIE)
  if (!sessionId || sessionId.length < 32) return null

  const db = useDb()
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      firstName: users.firstName,
      lastName: users.lastName,
      status: users.status,
      totpEnabled: users.totpEnabled,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())))
    .limit(1)

  const row = rows[0]
  if (!row || row.status !== 'active') return null
  return { ...row, role: row.role as UserRole, sessionId }
}

/** CSRF double soumission — vérifié sur toute mutation. */
export function verifyCsrf(event: H3Event): void {
  const cookieToken = getCookie(event, CSRF_COOKIE)
  const headerToken = getHeader(event, CSRF_HEADER)
  if (!cookieToken || !headerToken || cookieToken.length < 32 || !safeEqual(cookieToken, headerToken)) {
    throw createError({ statusCode: 403, statusMessage: 'Requête non autorisée (jeton CSRF invalide).' })
  }
}

function getHeader(event: H3Event, name: string): string | undefined {
  const value = event.node.req.headers[name]
  return Array.isArray(value) ? value[0] : value
}

/**
 * Garde à appeler en première ligne de chaque handler protégé :
 * 401 si non connecté, 403 si rôle non autorisé, 403 CSRF sur mutation.
 */
export async function requireUser(event: H3Event, allowedRoles?: UserRole[]): Promise<AuthUser> {
  const user = await getAuthUser(event)
  if (!user) {
    throw createError({ statusCode: 401, statusMessage: 'Connexion requise.' })
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Accès réservé.' })
  }
  if (event.method !== 'GET' && event.method !== 'HEAD' && event.method !== 'OPTIONS') {
    verifyCsrf(event)
  }
  return user
}

/** Raccourcis de lisibilité dans les handlers. */
export const requirePatient = (event: H3Event) => requireUser(event, ['PATIENT'])
export const requireMedecin = (event: H3Event) => requireUser(event, ['MEDECIN'])
export const requirePersonnel = (event: H3Event) => requireUser(event, ['PERSONNEL', 'ADMIN'])
export const requireAdmin = (event: H3Event) => requireUser(event, ['ADMIN'])
/**
 * Membres du cabinet : le praticien est propriétaire de son outil (le client
 * est lui-même médecin) et accède à la vue de gestion avec le personnel.
 */
export const requireCabinet = (event: H3Event) => requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])

export function assertSecretConfigured(): void {
  sessionSecret()
}

export { USER_ROLES }
