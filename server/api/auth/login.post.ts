import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import bcrypt from 'bcryptjs'
import { parseBody } from '../../utils/parse'
import { loginSchema } from '../../utils/validation'
import { enforceRateLimit, clearRateLimit } from '../../utils/rate-limit'
import { requestIpHash, decryptAtRest, safeEqual, sha256Hex } from '../../utils/crypto'
import { useDb } from '../../database/connection'
import { users } from '../../database/schema'
import { createSession } from '../../utils/auth'
import { logAudit } from '../../utils/audit'
import { verifyTotp } from '../../utils/totp'

/** Tentatives internes de verrouillage avant blocage temporaire du compte. */
const MAX_ACCOUNT_ATTEMPTS = 10
const LOCK_MINUTES = 30

/**
 * Connexion (tous rôles) — messages génériques (anti-énumération),
 * rate limit par IP, verrouillage progressif du compte, A2F TOTP pour les
 * comptes internes qui l'ont activée, rechargé depuis la base.
 */
export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, 'login')
  const input = await parseBody(event, loginSchema)
  const db = useDb()
  const ipHash = requestIpHash(event)

  const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1)

  const genericError = () =>
    createError({ statusCode: 401, statusMessage: 'Identifiants incorrects.' })

  if (!user || user.status !== 'active') {
    await logAudit({ action: 'login_failed', entityType: 'user', detail: { reason: 'inconnu_ou_inactif' }, ipHash })
    throw genericError()
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw createError({ statusCode: 429, statusMessage: 'Compte temporairement verrouillé après plusieurs échecs. Réessayez plus tard.' })
  }

  const passwordOk = await bcrypt.compare(input.password, user.passwordHash)
  if (!passwordOk) {
    const failed = user.failedLoginCount + 1
    await db
      .update(users)
      .set({
        failedLoginCount: failed,
        lockedUntil: failed >= MAX_ACCOUNT_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
    await logAudit({ actorUserId: user.id, action: 'login_failed', entityType: 'user', entityId: user.id, ipHash })
    throw genericError()
  }

  // A2F : obligatoire si activée (comptes internes) — code TOTP ou code de secours
  if (user.totpEnabled) {
    if (!input.totpCode) {
      throw createError({ statusCode: 401, statusMessage: 'Code d’authentification à deux facteurs requis.', data: { needTotp: true } })
    }
    let totpOk = false
    const secret = user.totpSecret ? decryptAtRest(user.totpSecret) : null
    if (secret && verifyTotp(secret, input.totpCode)) {
      totpOk = true
    } else {
      // code de secours à usage unique ?
      const codes: string[] = JSON.parse(user.recoveryCodes || '[]')
      const provided = sha256Hex(input.totpCode.trim())
      const index = codes.findIndex((hash) => safeEqual(hash, provided))
      if (index !== -1) {
        codes.splice(index, 1)
        await db.update(users).set({ recoveryCodes: JSON.stringify(codes), updatedAt: new Date() }).where(eq(users.id, user.id))
        totpOk = true
      }
    }
    if (!totpOk) {
      await logAudit({ actorUserId: user.id, action: 'login_failed', entityType: 'user', entityId: user.id, detail: { reason: 'totp' }, ipHash })
      throw genericError()
    }
  }

  await db
    .update(users)
    .set({ failedLoginCount: 0, lockedUntil: null, updatedAt: new Date() })
    .where(eq(users.id, user.id))
  await clearRateLimit(event, 'login')

  await createSession(event, user)

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role as never,
    action: 'login',
    entityType: 'user',
    entityId: user.id,
    ipHash,
  })

  return {
    ok: true,
    role: user.role,
    firstName: user.firstName,
    emailVerified: Boolean(user.emailVerifiedAt),
  }
})
