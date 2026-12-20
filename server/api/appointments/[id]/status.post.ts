import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { OCCUPYING_STATUSES } from '../../../utils/business'
import { useDb } from '../../../database/connection'
import { appointments } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'
import { NO_SHOW_ALERT_THRESHOLD } from '../../../utils/business'
import { sendEmail, renderCancellation } from '../../../utils/email'

const bodySchema = z.object({
  /** completed | no_show */
  status: z.enum(['completed', 'no_show']),
  note: z.string().trim().max(300).optional(),
})

/**
 * Marquer un rendez-vous terminé ou patient absent.
 * Réservé au praticien concerné, au personnel et à l'admin.
 * Après N absences, le secrétariat est averti (aucune sanction automatique).
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  const { status, note } = await parseBody(event, bodySchema)

  const row = await loadAuthorizedAppointment(event, id, user, ['MEDECIN', 'PERSONNEL', 'ADMIN'])
  const appt = row.appointment

  if (!OCCUPYING_STATUSES.includes(appt.status as never)) {
    throw createError({ statusCode: 409, statusMessage: 'Ce rendez-vous ne peut plus être modifié.' })
  }

  const db = useDb()
  await db
    .update(appointments)
    .set({ status, staffNote: note?.slice(0, 300) ?? appt.staffNote, updatedAt: new Date() })
    .where(eq(appointments.id, id))

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'appointment',
    entityId: id,
    patientId: appt.patientId,
    detail: { newStatus: status },
  })

  // notification de changement de statut au patient
  const content = renderCancellation({
    patientName: row.patientFirstName,
    doctorName: '',
    startsAt: appt.startsAt,
    mode: appt.mode,
  })
  await sendEmail({
    to: row.patientEmail,
    toName: row.patientFirstName,
    template: 'status-change',
    subject: status === 'completed' ? 'Votre rendez-vous est terminé' : 'Absence enregistrée à votre rendez-vous',
    html: status === 'completed'
      ? `<p>Bonjour ${row.patientFirstName}, votre rendez-vous a été marqué comme effectué. Vous pouvez réserver une nouvelle consultation depuis votre compte.</p>`
      : `<p>Bonjour ${row.patientFirstName}, votre absence a été enregistrée pour le rendez-vous passé. Après ${NO_SHOW_ALERT_THRESHOLD} absences, le secrétariat est informé.</p>`,
    userId: user.id,
    appointmentId: id,
  })

  return { ok: true }
})
