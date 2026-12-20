import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { FREE_CANCELLATION_HOURS, OCCUPYING_STATUSES } from '../../../utils/business'
import { useDb } from '../../../database/connection'
import { appointments, users, doctors, patients, specialties, locations } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'
import { sendEmail, renderCancellation } from '../../../utils/email'
import { formatDateTimeFr } from '../../../utils/dates'

const bodySchema = z.object({
  reason: z.string().trim().max(300).optional(),
})

/**
 * Annulation d'un rendez-vous.
 * - Patient : ses RDV à venir ; signalé si < 24 h (règle du cahier des charges).
 * - Médecin : ses RDV. Personnel/admin : tous.
 * E-mails d'annulation au patient et au praticien.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN'])
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  const { reason } = await parseBody(event, bodySchema)

  const row = await loadAuthorizedAppointment(event, id, user)
  const appt = row.appointment

  if (!OCCUPYING_STATUSES.includes(appt.status as never)) {
    throw createError({ statusCode: 409, statusMessage: 'Ce rendez-vous ne peut plus être annulé (déjà traité ou annulé).' })
  }
  if (appt.startsAt <= new Date()) {
    throw createError({ statusCode: 409, statusMessage: 'Ce rendez-vous est déjà passé.' })
  }

  const lateCancellation = appt.startsAt.getTime() - Date.now() < FREE_CANCELLATION_HOURS * 3600 * 1000

  const db = useDb()
  await db
    .update(appointments)
    .set({
      status: 'cancelled',
      cancelledAt: new Date(),
      cancellationReason: reason?.slice(0, 300) ?? null,
      updatedAt: new Date(),
    })
    .where(eq(appointments.id, id))

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'appointment',
    entityId: id,
    patientId: row.appointment.patientId,
    detail: { cancelled: true, lateCancellation },
  })

  // e-mails (patient + praticien)
  const dbInfo = await db
    .select({
      patientEmail: users.email,
      patientFirstName: users.firstName,
      doctorUserId: doctors.userId,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .where(eq(appointments.id, id))
    .limit(1)

  const info = dbInfo[0]
  if (info) {
    const [doctorUser] = await db
      .select({ email: users.email, firstName: users.firstName })
      .from(users)
      .where(eq(users.id, info.doctorUserId))
      .limit(1)

    const patientContent = renderCancellation({
      patientName: info.patientFirstName,
      doctorName: doctorUser ? `Dr ${doctorUser.firstName}` : '',
      startsAt: appt.startsAt,
      mode: appt.mode,
    }, user.role !== 'PATIENT')
    await sendEmail({
      to: info.patientEmail,
      toName: info.patientFirstName,
      template: 'cancellation',
      subject: patientContent.subject,
      html: patientContent.html,
      userId: user.id,
      appointmentId: id,
    })

    if (doctorUser) {
      await sendEmail({
        to: doctorUser.email,
        toName: doctorUser.firstName,
        template: 'cancellation',
        subject: `Annulation patient — ${formatDateTimeFr(appt.startsAt)}`,
        html: `<p>Le rendez-vous du ${formatDateTimeFr(appt.startsAt)} avec ${info.patientFirstName} ${row.patientLastName} a été annulé.</p>`,
        appointmentId: id,
      })
    }
  }

  return { ok: true, lateCancellation }
})
