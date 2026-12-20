import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { verifyTotp } from '../../../utils/totp'
import { decryptAtRest, randomToken, sha256Hex } from '../../../utils/crypto'
import { useDb } from '../../../database/connection'
import { users } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'

const bodySchema = z.object({ code: z.string().trim().min(6).max(8) })

/**
 * A2F (TOTP) — étape 2 : vérifie un code, active l'A2F et renvoie 10 codes de
 * secours (hachés en base, montrés une seule fois).
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])
  const { code } = await parseBody(event, bodySchema)

  const db = useDb()
  const [row] = await db.select({ totpSecret: users.totpSecret }).from(users).where(eq(users.id, user.id)).limit(1)

  if (!row?.totpSecret) {
    throw createError({ statusCode: 400, statusMessage: 'Commencez par initialiser l’authentification à deux facteurs.' })
  }

  const secret = decryptAtRest(row.totpSecret)
  if (!verifyTotp(secret, code)) {
    throw createError({ statusCode: 400, statusMessage: 'Code incorrect. Vérifiez votre application d’authentification.' })
  }

  // 10 codes de secours à usage unique, hachés en base
  const recoveryCodes = Array.from({ length: 10 }, () => randomToken(10))
  const recoveryHashes = recoveryCodes.map((c) => sha256Hex(c))

  await db
    .update(users)
    .set({ totpEnabled: true, recoveryCodes: recoveryHashes, updatedAt: new Date() })
    .where(eq(users.id, user.id))

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'user',
    entityId: user.id,
    detail: { totpEnabled: true },
  })

  return { ok: true, recoveryCodes }
})
