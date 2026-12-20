import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseBody } from '../../../utils/parse'
import { bookSchema } from '../../../utils/validation'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { bookAppointment } from '../../../utils/slots'
import { OCCUPYING_STATUSES } from '../../../utils/business'
import { useDb } from '../../../database/connection'
import { appointments } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'
import { sendEmail, renderRescheduled } from '../../../utils/email'

const bodySchema = bookSchema.pick({ doctorId: true, day: true, time: true, reasonId: true, mode: true })

/**
 * Report d'un rendez-vous : annule l'ancien (statut `rescheduled`, chaîné au
 * nouveau) et réserve le nouveau créneau dans la même opération logique.
 * Si la réservation échoue (créneau pris), l'ancien RDV reste intact.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN'])
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  const input = await parseBody(event, bodySchema)

  const row = await loadAuthorizedAppointment(event, id, user)
  const appt = row.appointment

  if (!OCCUPYING_STATUSES.includes(appt.status as never)) {
    throw createError({ statusCode: 409, statusMessage: 'Ce rendez-vous ne peut plus être reporté.' })
  }
  if (appt.startsAt <= new Date()) {
    throw createError({ statusCode: 409, statusMessage: 'Ce rendez-vous est déjà passé : réservez simplement un nouveau créneau.' })
  }

  const created = await bookAppointment({
    doctorId: input.doctorId ?? appt.doctorId,
    patientId: appt.patientId,
    bookedByUserId: user.id,
    day: input.day,
    time: input.time,
    reasonId: input.reasonId ?? appt.reasonId ?? undefined,
    mode: input.mode ?? (appt.mode as 'in_person' | 'video'),
  })

  const db = useDb()
  await db
    .update(appointments)
    .set({ status: 'rescheduled', updatedAt: new Date() })
    .where(eq(appointments.id, id))
  await db
    .update(appointments)
    .set({ rescheduledFromId: id, updatedAt: new Date() })
    .where(eq(appointments.id, created.id))

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'appointment',
    entityId: created.id,
    patientId: appt.patientId,
    detail: { rescheduledFrom: id, newStartsAt: created.startsAt.toISOString() },
  })

  const content = renderRescheduled({
    patientName: row.patientFirstName,
    doctorName: '',
    startsAt: created.startsAt,
    mode: created.status === 'confirmed' ? (input.mode ?? 'in_person') : 'in_person',
  })
  await sendEmail({
    to: row.patientEmail,
    toName: row.patientFirstName,
    template: 'rescheduled',
    subject: content.subject,
    html: content.html,
    userId: user.id,
    appointmentId: created.id,
  })

  return { ok: true, appointment: created }
})
