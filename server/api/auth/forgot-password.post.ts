import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../utils/parse'
import { emailSchema } from '../../utils/validation'
import { enforceRateLimit } from '../../utils/rate-limit'
import { randomToken, sha256Hex, requestIpHash } from '../../utils/crypto'
import { useDb } from '../../database/connection'
import { emailTokens, users } from '../../database/schema'
import { sendEmail, renderAccount } from '../../utils/email'
import { useRuntimeConfig } from '#imports'

const bodySchema = z.object({ email: emailSchema })

/**
 * Demande de réinitialisation de mot de passe.
 * Anti-énumération : réponse identique que le compte existe ou non.
 */
export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, 'reset')
  const { email } = await parseBody(event, bodySchema)
  const db = useDb()

  const [user] = await db
    .select({ id: users.id, firstName: users.firstName, lastName: users.lastName, status: users.status })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (user && user.status === 'active') {
    const token = randomToken(32)
    await db.insert(emailTokens).values({
      userId: user.id,
      purpose: 'reset_password',
      tokenHash: sha256Hex(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })
    const config = useRuntimeConfig()
    const resetUrl = `${config.public.appUrl}/reinitialisation?token=${encodeURIComponent(token)}`
    const content = renderAccount('reset', user.firstName, resetUrl)
    await sendEmail({
      to: email,
      toName: `${user.firstName} ${user.lastName}`,
      template: 'account',
      subject: content.subject,
      html: content.html,
      userId: user.id,
    })
    void requestIpHash(event) // IP non stockée ici, le rate limit suffit
  }

  // réponse constante quelle que soit l'existence du compte
  return { ok: true, message: 'Si un compte existe pour cette adresse, un e-mail de réinitialisation a été envoyé.' }
})
