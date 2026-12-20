import { and, eq, lt, sql } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'
import { useDb } from '../database/connection'
import { loginAttempts } from '../database/schema'
import { hmac, requestIp } from './crypto'

/**
 * Limitation de débit persistante en base (survit aux redéploiements, partagée
 * entre instances Vercel) — pattern Carrelfolio, généralisé par finalité.
 * Fenêtre glissante, upsert atomique, purge des enregistrements anciens.
 */

interface LimitRule {
  maxAttempts: number
  windowMinutes: number
  message: string
}

export const RATE_RULES = {
  login: { maxAttempts: 8, windowMinutes: 15, message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  register: { maxAttempts: 5, windowMinutes: 60, message: 'Trop d’inscriptions depuis cette adresse. Réessayez plus tard.' },
  reset: { maxAttempts: 5, windowMinutes: 60, message: 'Trop de demandes de réinitialisation. Réessayez plus tard.' },
  contact: { maxAttempts: 5, windowMinutes: 60, message: 'Trop de messages envoyés. Réessayez plus tard.' },
  'public-booking': { maxAttempts: 60, windowMinutes: 10, message: 'Trop de consultations de créneaux. Patientez un instant.' },
} as const satisfies Record<string, LimitRule>

export type RatePurpose = keyof typeof RATE_RULES

function ipHash(event: H3Event): string {
  return hmac(requestIp(event))
}

/** Enregistre une tentative et lève une 429 si la limite est dépassée. */
export async function enforceRateLimit(event: H3Event, purpose: RatePurpose): Promise<void> {
  const rule = RATE_RULES[purpose]
  const hash = ipHash(event)
  const db = useDb()
  const now = new Date()
  const cutoff = new Date(now.getTime() - rule.windowMinutes * 60 * 1000)

  const [record] = await db
    .insert(loginAttempts)
    .values({ ipHash: hash, purpose, attempts: 1, windowStartedAt: now })
    .onConflictDoUpdate({
      target: [loginAttempts.ipHash, loginAttempts.purpose],
      set: {
        attempts: sql`CASE WHEN ${loginAttempts.windowStartedAt} <= ${cutoff.toISOString()} THEN 1 ELSE ${loginAttempts.attempts} + 1 END`,
        windowStartedAt: sql`CASE WHEN ${loginAttempts.windowStartedAt} <= ${cutoff.toISOString()} THEN ${now.toISOString()}::timestamptz ELSE ${loginAttempts.windowStartedAt} END`,
        updatedAt: now,
      },
    })
    .returning({ attempts: loginAttempts.attempts })

  if ((record?.attempts ?? 0) > rule.maxAttempts) {
    throw createError({ statusCode: 429, statusMessage: rule.message })
  }

  // purge opportuniste des enregistrements anciens (> 24 h)
  if (Math.random() < 0.05) {
    const dayAgo = new Date(now.getTime() - 24 * 3600 * 1000)
    await db.delete(loginAttempts).where(lt(loginAttempts.updatedAt, dayAgo))
  }
}

/** Réinitialise le compteur après un succès. */
export async function clearRateLimit(event: H3Event, purpose: RatePurpose): Promise<void> {
  await useDb()
    .delete(loginAttempts)
    .where(and(eq(loginAttempts.ipHash, ipHash(event)), eq(loginAttempts.purpose, purpose)))
}
