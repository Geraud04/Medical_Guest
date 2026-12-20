import { eq } from 'drizzle-orm'
import { createError, getHeader, readRawBody } from 'h3'
import { verifyFedapaySignature, mapFedapayStatus } from '../../utils/fedapay'
import { useDb } from '../../database/connection'
import { payments, appointments, users, patients, doctors } from '../../database/schema'
import { logAudit } from '../../utils/audit'
import { sendEmail, renderPaymentReceipt } from '../../utils/email'
import { formatDateTimeFr } from '../../utils/dates'

/**
 * WEBHOOK FedaPay — endpoint UNIQUE (leçon de l'audit Plume d'Ombres : deux
 * configs de webhook coexistaient et cassaient les livraisons).
 * - Vérification de signature (anti-falsification)
 * - Idempotence : re-traiter le même événement est sans effet
 * - Aucune erreur détaillée renvoyée à l'extérieur (502 générique si panne)
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const secret = config.fedapayWebhookSecret as string

  const signature = getHeader(event, 'verify-signature') || getHeader(event, 'x-fedapay-signature')
  const rawBody = (await readRawBody(event)) || ''

  if (!secret || !verifyFedapaySignature(rawBody, signature, secret)) {
    throw createError({ statusCode: 401, statusMessage: 'Signature de webhook invalide.' })
  }

  let payload: { name?: string; entity?: { id?: number; status?: string } }
  try {
    payload = JSON.parse(rawBody)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Payload invalide.' })
  }

  const transactionId = payload.entity?.id != null ? String(payload.entity.id) : null
  if (!transactionId) {
    return { ok: true, ignored: 'pas de référence de transaction' }
  }

  const db = useDb()
  const [payment] = await db.select().from(payments).where(eq(payments.providerRef, transactionId)).limit(1)
  if (!payment) {
    return { ok: true, ignored: 'transaction inconnue' }
  }

  const newStatus = mapFedapayStatus(payload.entity?.status)
  if (!newStatus) {
    await db.update(payments).set({ lastEvent: payload.name ?? 'unknown', updatedAt: new Date() }).where(eq(payments.id, payment.id))
    return { ok: true, ignored: 'événement non géré' }
  }

  // idempotence : rien à faire si déjà dans cet état
  if (payment.status === newStatus) {
    return { ok: true, idempotent: true }
  }

  await db
    .update(payments)
    .set({ status: newStatus, lastEvent: payload.name ?? null, reconciledAt: new Date(), updatedAt: new Date() })
    .where(eq(payments.id, payment.id))

  await logAudit({
    action: 'payment',
    entityType: 'payment',
    entityId: payment.id,
    patientId: undefined,
    detail: { webhook: payload.name, status: newStatus, ref: transactionId },
  })

  // reçu par e-mail en cas de paiement confirmé
  if (newStatus === 'paid') {
    const [apptRow] = await db
      .select({
        patientEmail: users.email,
        patientFirstName: users.firstName,
        startsAt: appointments.startsAt,
        currency: payments.currency,
        amountCents: payments.amountCents,
        doctorUserId: doctors.userId,
      })
      .from(payments)
      .innerJoin(appointments, eq(appointments.id, payments.appointmentId))
      .innerJoin(patients, eq(patients.id, appointments.patientId))
      .innerJoin(users, eq(users.id, patients.userId))
      .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
      .where(eq(payments.id, payment.id))
      .limit(1)
    if (apptRow) {
      const [docUser] = await db
        .select({ firstName: users.firstName, lastName: users.lastName })
        .from(users)
        .where(eq(users.id, apptRow.doctorUserId))
        .limit(1)
      const content = renderPaymentReceipt({
        patientName: apptRow.patientFirstName,
        doctorName: docUser ? `Dr ${docUser.firstName} ${docUser.lastName}` : '',
        startsAt: apptRow.startsAt,
        mode: 'in_person',
        amountLabel: formatAmount(apptRow.amountCents, apptRow.currency),
      })
      await sendEmail({
        to: apptRow.patientEmail,
        template: 'payment-receipt',
        subject: content.subject,
        html: content.html,
        appointmentId: payment.appointmentId,
      })
    }
  }

  return { ok: true }
})

function formatAmount(amountCents: number, currency: string): string {
  if (currency === 'XOF') return `${amountCents.toLocaleString('fr-FR')} XOF`
  return `${(amountCents / 100).toFixed(2)} ${currency}`
}
