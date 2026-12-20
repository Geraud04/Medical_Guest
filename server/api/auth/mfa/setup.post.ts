import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { z } from 'zod'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { generateTotpSecret, totpUri, verifyTotp } from '../../../utils/totp'
import { encryptAtRest } from '../../../utils/crypto'
import { useDb } from '../../../database/connection'
import { users } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'

/**
 * A2F (TOTP) — étape 1 : génère un secret (chiffré au repos, non encore activé)
 * et renvoie l'URI otpauth pour le QR code. Comptes internes uniquement.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])

  const db = useDb()
  const secret = generateTotpSecret()
  await db
    .update(users)
    .set({ totpSecret: encryptAtRest(secret), totpEnabled: false, updatedAt: new Date() })
    .where(eq(users.id, user.id))

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'user',
    entityId: user.id,
    detail: { totpSetupStarted: true },
  })

  return { otpauthUri: totpUri(secret, user.email) }
})
