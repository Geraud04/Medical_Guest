import { and, eq, gt, isNull } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { useDb } from '../../database/connection'
import { emailTokens, users } from '../../database/schema'
import { sha256Hex } from '../../utils/crypto'
import { logAudit } from '../../utils/audit'

/**
 * Vérification d'adresse électronique — jeton à usage unique, haché, expirant.
 * La route est appelée par un lien e-mail : on renvoie une page HTML minimale
 * (pas de JSON) avec redirection vers l'application.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const token = typeof query.token === 'string' ? query.token : ''
  const config = useRuntimeConfig()
  const appUrl = config.public.appUrl as string

  if (!token || token.length < 20) {
    await sendResponse(event, false, appUrl)
    return
  }

  const db = useDb()
  const [record] = await db
    .select()
    .from(emailTokens)
    .where(
      and(
        eq(emailTokens.tokenHash, sha256Hex(token)),
        eq(emailTokens.purpose, 'verify_email'),
        isNull(emailTokens.usedAt),
        gt(emailTokens.expiresAt, new Date()),
      ),
    )
    .limit(1)

  if (!record) {
    await sendResponse(event, false, appUrl)
    return
  }

  await db.transaction(async (tx) => {
    await tx.update(emailTokens).set({ usedAt: new Date() }).where(eq(emailTokens.id, record.id))
    await tx.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, record.userId))
  })

  await logAudit({ actorUserId: record.userId, action: 'update', entityType: 'user', entityId: record.userId, detail: { emailVerified: true } })
  await sendResponse(event, true, appUrl)
})

function sendResponse(event: H3Event, ok: boolean, appUrl: string) {
  // redirection vers la page dédiée de l'application
  event.node.res.statusCode = 302
  event.node.res.setHeader('location', `${appUrl}/connexion?verifie=${ok ? '1' : '0'}`)
  event.node.res.end()
}
