import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { randomToken } from '../../utils/crypto'
import { requireUser } from '../../utils/auth'
import { loadAuthorizedAppointment } from '../../utils/appointments'
import { isFedapayConfigured, createCheckoutSession } from '../../utils/fedapay'
import { useDb } from '../../database/connection'
import { payments, doctors, users, patients } from '../../database/schema'
import { logAudit } from '../../utils/audit'

const bodySchema = z.object({ appointmentId: z.coerce.number().int().positive() })

/**
 * Initialise la session de paiement FedaPay pour un rendez-vous.
 * Un seul paiement actif par RDV (idempotence) : si un paiement en attente
 * existe déjà, son lien est renvoyé.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['PATIENT', 'PERSONNEL', 'ADMIN'])
  const { appointmentId } = await parseBody(event, bodySchema)

  const row = await loadAuthorizedAppointment(event, appointmentId, user)
  const appt = row.appointment

  if (!isFedapayConfigured()) {
    throw createError({ statusCode: 503, statusMessage: 'Le paiement en ligne n’est pas encore disponible. Le règlement se fait sur place.' })
  }

  const db = useDb()
  const [fee] = await db
    .select({ amountCents: doctors.consultationFeeCents, currency: doctors.currency })
    .from(doctors)
    .where(eq(doctors.id, appt.doctorId))
    .limit(1)
  if (!fee?.amountCents || fee.amountCents <= 0) {
    throw createError({ statusCode: 409, statusMessage: 'Cette consultation n’est pas facturable en ligne.' })
  }

  // paiement déjà en cours ou payé ?
  const [existing] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.appointmentId, appointmentId), eq(payments.status, 'pending')))
    .limit(1)

  if (existing?.providerRef) {
    return { ok: true, alreadyPending: true }
  }

  // nom du patient pour FedaPay
  const [patientUser] = await db
    .select({ email: users.email, firstName: users.firstName, lastName: users.lastName })
    .from(patients)
    .innerJoin(users, eq(users.id, patients.userId))
    .where(eq(patients.id, appt.patientId))
    .limit(1)
  if (!patientUser) throw createError({ statusCode: 404, statusMessage: 'Patient introuvable.' })

  const config = useRuntimeConfig()
  const idempotencyKey = randomToken(16)
  const description = `Consultation médicale — RDV #${appointmentId}`

  const session = await createCheckoutSession({
    amountCents: fee.amountCents,
    currency: fee.currency,
    description,
    customerEmail: patientUser.email,
    customerFirstName: patientUser.firstName,
    customerLastName: patientUser.lastName,
    callbackUrl: `${config.public.appUrl}/paiement/retour?appointment=${appointmentId}`,
  })

  if (existing) {
    await db
      .update(payments)
      .set({ providerRef: session.transactionRef, idempotencyKey, updatedAt: new Date() })
      .where(eq(payments.id, existing.id))
  } else {
    await db.insert(payments).values({
      appointmentId,
      amountCents: fee.amountCents,
      currency: fee.currency,
      status: 'pending',
      providerRef: session.transactionRef,
      idempotencyKey,
    })
  }

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'payment',
    entityType: 'payment',
    entityId: appointmentId,
    patientId: appt.patientId,
    detail: { init: true, ref: session.transactionRef },
  })

  return { ok: true, checkoutUrl: session.url }
})
