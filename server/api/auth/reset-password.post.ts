import { and, eq, gt, isNull } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../utils/parse'
import { passwordSchema } from '../../utils/validation'
import { enforceRateLimit } from '../../utils/rate-limit'
import { randomToken, sha256Hex } from '../../utils/crypto'
import { useDb } from '../../database/connection'
import { emailTokens, sessions, users } from '../../database/schema'
import { logAudit } from '../../utils/audit'

const bodySchema = z.object({
  token: z.string().min(20),
  password: passwordSchema,
})

/** Réinitialisation effective : jeton à usage unique + invalidation de toutes les sessions. */
export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, 'reset')
  const { token, password } = await parseBody(event, bodySchema)
  const db = useDb()

  const [record] = await db
    .select()
    .from(emailTokens)
    .where(
      and(
        eq(emailTokens.tokenHash, sha256Hex(token)),
        eq(emailTokens.purpose, 'reset_password'),
        isNull(emailTokens.usedAt),
        gt(emailTokens.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (!record) {
    return { ok: false, message: 'Lien invalide ou expiré. Refaites une demande.' }
  }

  const bcrypt = await import('bcryptjs')
  const passwordHash = await bcrypt.hash(password, 12)

  await db.transaction(async (tx) => {
    await tx.update(emailTokens).set({ usedAt: new Date() }).where(eq(emailTokens.id, record.id))
    await tx
      .update(users)
      .set({ passwordHash, failedLoginCount: 0, lockedUntil: null, updatedAt: new Date() })
      .where(eq(users.id, record.userId))
    // toute session existante est révoquée
    await tx.delete(sessions).where(eq(sessions.userId, record.userId))
  })

  await logAudit({
    actorUserId: record.userId,
    action: 'update',
    entityType: 'user',
    entityId: record.userId,
    detail: { passwordReset: true, sessionsRevoked: true },
  })

  return { ok: true, message: 'Mot de passe mis à jour. Vous pouvez vous connecter.' }
})
