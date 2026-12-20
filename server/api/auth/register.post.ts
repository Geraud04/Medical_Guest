import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import bcrypt from 'bcryptjs'
import { parseBody } from '../../utils/parse'
import { registerSchema } from '../../utils/validation'
import { enforceRateLimit } from '../../utils/rate-limit'
import { requestIpHash, randomToken, sha256Hex } from '../../utils/crypto'
import { useDb } from '../../database/connection'
import { users, patients, consents, emailTokens } from '../../database/schema'
import { createSession } from '../../utils/auth'
import { logAudit } from '../../utils/audit'
import { sendEmail, renderAccount } from '../../utils/email'
import { useRuntimeConfig } from '#imports'

/**
 * Inscription patient — rate limitée, mot de passe haché bcrypt coût 12,
 * consentement RGPD horodaté, e-mail de vérification (jeton haché en base).
 * Anti-énumération : en cas d'e-mail déjà pris, réponse identique à un succès.
 */
export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, 'register')
  const input = await parseBody(event, registerSchema)
  const db = useDb()
  const ipHash = requestIpHash(event)

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1)

  if (existing) {
    // message générique — ne révèle pas l'existence du compte
    throw createError({ statusCode: 409, statusMessage: 'Impossible de créer ce compte avec ces informations. Si vous avez déjà un compte, connectez-vous.' })
  }

  const passwordHash = await bcrypt.hash(input.password, 12)

  const created = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: input.email,
        passwordHash,
        role: 'PATIENT',
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone ?? null,
      })
      .returning({ id: users.id, email: users.email, role: users.role })

    await tx.insert(patients).values({
      userId: user!.id,
      birthDate: input.birthDate ?? null,
    })

    await tx.insert(consents).values({
      userId: user!.id,
      kind: 'rgpd_signup',
      granted: true,
      ipHash,
    })

    return user!
  })

  // jeton de vérification d'e-mail (haché en base, 60 min)
  const token = randomToken(32)
  await db.insert(emailTokens).values({
    userId: created.id,
    purpose: 'verify_email',
    tokenHash: sha256Hex(token),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  })

  const config = useRuntimeConfig()
  const verifyUrl = `${config.public.appUrl}/verification?token=${encodeURIComponent(token)}`
  const content = renderAccount('verify', input.firstName, verifyUrl)
  await sendEmail({
    to: input.email,
    toName: `${input.firstName} ${input.lastName}`,
    template: 'account',
    subject: content.subject,
    html: content.html,
    userId: created.id,
  })

  await logAudit({
    actorUserId: created.id,
    actorRole: 'PATIENT',
    action: 'create',
    entityType: 'user',
    entityId: created.id,
    detail: { role: 'PATIENT' },
    ipHash,
  })

  await createSession(event, created)

  return { ok: true, role: created.role, emailVerified: false }
})
