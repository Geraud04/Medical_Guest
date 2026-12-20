import { eq } from 'drizzle-orm'
import { createError, getQuery } from 'h3'
import { parseBody } from '../../utils/parse'
import { patientProfileSchema } from '../../utils/validation'
import { requirePatient } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { patients, users, notificationPreferences } from '../../database/schema'
import { logAudit } from '../../utils/audit'

/**
 * Fiche patient.
 * GET : profil complet. PATCH : mise à jour (le patient ne peut pas changer
 * son e-mail ni son identité — celles-ci passent par le support/admin).
 * DELETE (?purge=1) : droit RGPD à l'effacement — anonymisation du compte.
 */
export default defineEventHandler(async (event) => {
  const user = await requirePatient(event)
  const db = useDb()

  const [profile] = await db.select().from(patients).where(eq(patients.userId, user.id)).limit(1)
  if (!profile) throw createError({ statusCode: 404, statusMessage: 'Profil patient introuvable.' })

  if (event.method === 'GET') {
    const [prefs] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, user.id))
      .limit(1)
    return {
      profile: {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        birthDate: profile.birthDate,
        gender: profile.gender,
        address: profile.address,
        city: profile.city,
        postalCode: profile.postalCode,
        trustedPersonName: profile.trustedPersonName,
        trustedPersonContact: profile.trustedPersonContact,
        insuranceNumber: profile.insuranceNumber,
        emailVerified: Boolean(user.emailVerifiedAt),
      },
      preferences: prefs ?? { remindersEnabled: true, cancellationsEnabled: true },
    }
  }

  if (event.method === 'PATCH') {
    const input = await parseBody(event, patientProfileSchema)
    await db
      .update(patients)
      .set({
        birthDate: input.birthDate ?? profile.birthDate,
        gender: input.gender ?? profile.gender,
        address: input.address ?? profile.address,
        city: input.city ?? profile.city,
        postalCode: input.postalCode ?? profile.postalCode,
        trustedPersonName: input.trustedPersonName ?? profile.trustedPersonName,
        trustedPersonContact: input.trustedPersonContact ?? profile.trustedPersonContact,
        insuranceNumber: input.insuranceNumber ?? profile.insuranceNumber,
        updatedAt: new Date(),
      })
      .where(eq(patients.id, profile.id))
    if (input.phone) {
      await db.update(users).set({ phone: input.phone, updatedAt: new Date() }).where(eq(users.id, user.id))
    }
    await logAudit({
      actorUserId: user.id,
      actorRole: 'PATIENT',
      action: 'update',
      entityType: 'patient',
      entityId: profile.id,
      patientId: profile.id,
      detail: { fields: Object.keys(input) },
    })
    return { ok: true }
  }

  if (event.method === 'DELETE') {
    // RGPD : anonymisation — l'identité est supprimée, les RDV passés sont
    // conservés (obligation légale de traçabilité) mais détachés de la personne.
    const anonEmail = `supprime-${profile.id}@anonyme.local`
    await db.transaction(async (tx) => {
      await tx.update(users).set({
        email: anonEmail,
        firstName: 'Patient',
        lastName: 'Anonymisé',
        phone: null,
        status: 'disabled',
        passwordHash: 'compte-supprime',
        totpSecret: null,
        totpEnabled: false,
        recoveryCodes: null,
        updatedAt: new Date(),
      }).where(eq(users.id, user.id))
      await tx.update(patients).set({
        birthDate: null,
        gender: null,
        address: null,
        city: null,
        postalCode: null,
        trustedPersonName: null,
        trustedPersonContact: null,
        insuranceNumber: null,
        notes: null,
        updatedAt: new Date(),
      }).where(eq(patients.id, profile.id))
    })
    await logAudit({
      actorUserId: user.id,
      actorRole: 'PATIENT',
      action: 'purge',
      entityType: 'patient',
      entityId: profile.id,
      patientId: profile.id,
      detail: { anonymized: true },
    })
    return { ok: true, message: 'Vos données ont été supprimées. Les rendez-vous passés sont conservés de façon anonyme pour raisons légales.' }
  }

  throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée.' })
})
