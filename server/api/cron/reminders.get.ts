import { and, eq, gte, lt, isNull, or, not } from 'drizzle-orm'
import { createError } from 'h3'
import { useDb } from '../../database/connection'
import { appointments, emailTokens, patients, users, doctors, payments, notificationPreferences } from '../../database/schema'
import { sendEmail, renderReminder } from '../../utils/email'
import { fetchTransactionStatus, mapFedapayStatus, isFedapayConfigured } from '../../utils/fedapay'
import { REMINDER_WINDOW_HOURS } from '../../utils/business'
import { logAudit } from '../../utils/audit'
import { specialties, locations } from '../../database/schema'

/**
 * Tâche planifiée quotidienne (cron Vercel → GET /api/cron/reminders).
 * Protégée par CRON_SECRET (en-tête authorization: Bearer).
 * 1. Envoie les rappels J-1 aux patients concernés (opt-in respecté).
 * 2. Réconcilie les paiements FedaPay en attente (webhook raté → statut réel).
 * 3. Purge les jetons e-mail expirés.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const secret = config.cronSecret as string
  const provided = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '')
  if (!secret || !provided || provided !== secret) {
    throw createError({ statusCode: 401, statusMessage: 'Non autorisé.' })
  }

  const db = useDb()
  const now = new Date()
  const windowStart = new Date(now.getTime() + REMINDER_WINDOW_HOURS * 3600 * 1000 - 25 * 3600 * 1000)
  const windowEnd = new Date(now.getTime() + REMINDER_WINDOW_HOURS * 3600 * 1000 + 25 * 3600 * 1000)

  // --- 1. rappels J-1 : RDV confirmés dans la fenêtre, rappel jamais envoyé
  const due = await db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      mode: appointments.mode,
      patientEmail: users.email,
      patientFirstName: users.firstName,
      patientUserId: users.id,
      doctorUserId: doctors.userId,
      specialty: specialties.name,
      location: locations.name,
      remindersEnabled: notificationPreferences.remindersEnabled,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .leftJoin(locations, eq(locations.id, doctors.locationId))
    .leftJoin(notificationPreferences, eq(notificationPreferences.userId, users.id))
    .where(
      and(
        eq(appointments.status, 'confirmed'),
        gte(appointments.startsAt, windowStart),
        lt(appointments.startsAt, windowEnd),
      ),
    )
    .limit(500)

  let remindersSent = 0
  for (const appt of due) {
    if (appt.remindersEnabled === false) continue
    const [docUser] = await db
      .select({ firstName: users.firstName, lastName: users.lastName })
      .from(users)
      .where(eq(users.id, appt.doctorUserId))
      .limit(1)
    const content = renderReminder({
      patientName: appt.patientFirstName,
      doctorName: docUser ? `Dr ${docUser.firstName} ${docUser.lastName}` : '',
      specialty: appt.specialty ?? undefined,
      location: appt.location ?? undefined,
      startsAt: appt.startsAt,
      mode: appt.mode,
    })
    await sendEmail({
      to: appt.patientEmail,
      toName: appt.patientFirstName,
      template: 'reminder-24h',
      subject: content.subject,
      html: content.html,
      userId: appt.patientUserId,
      appointmentId: appt.id,
    })
    remindersSent++
  }

  // --- 2. réconciliation des paiements en attente
  let reconciled = 0
  if (isFedapayConfigured()) {
    const pending = await db
      .select()
      .from(payments)
      .where(and(eq(payments.status, 'pending'), isNull(payments.reconciledAt)))
      .limit(100)
    for (const payment of pending) {
      if (!payment.providerRef) continue
      const status = await fetchTransactionStatus(payment.providerRef)
      const mapped = mapFedapayStatus(status ?? undefined)
      if (mapped && mapped !== 'pending') {
        await db
          .update(payments)
          .set({ status: mapped, reconciledAt: new Date(), lastEvent: `reconcile:${status}`, updatedAt: new Date() })
          .where(eq(payments.id, payment.id))
        reconciled++
      } else if (payment.createdAt < new Date(now.getTime() - 48 * 3600 * 1000)) {
        // en attente depuis 48 h : marqué réconcilié-échec pour éviter les reprises infinies
        await db
          .update(payments)
          .set({ status: 'failed', reconciledAt: new Date(), lastEvent: 'reconcile:expired', updatedAt: new Date() })
          .where(eq(payments.id, payment.id))
        reconciled++
      }
    }
  }

  // --- 3. purge des jetons expirés (RGPD : minimisation)
  const purgedTokens = await db
    .delete(emailTokens)
    .where(or(lt(emailTokens.expiresAt, now), not(isNull(emailTokens.usedAt))))
    .returning({ id: emailTokens.id })

  await logAudit({
    action: 'read',
    entityType: 'cron',
    detail: { remindersSent, reconciled, purgedTokens: purgedTokens.length },
  })

  return { ok: true, remindersSent, paymentsReconciled: reconciled, tokensPurged: purgedTokens.length }
})

function getHeader(event: Parameters<typeof getHeader>[0], name: string): string | undefined {
  const value = event.node.req.headers[name]
  return Array.isArray(value) ? value[0] : value
}
