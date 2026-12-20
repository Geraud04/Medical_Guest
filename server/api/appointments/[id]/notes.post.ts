import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { useDb } from '../../../database/connection'
import { consultationNotes } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'

const bodySchema = z.object({
  /** texte simple — jamais de HTML (anti-XSS par construction) */
  content: z.string().trim().min(1, 'La note ne peut pas être vide').max(4000, 'Note trop longue'),
})

/** Notes de consultation — écriture réservée au praticien concerné. */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  const { content } = await parseBody(event, bodySchema)

  // MEDECIN uniquement sur SES rendez-vous ; personnel = lecture seule ailleurs
  const roles: ('MEDECIN' | 'PERSONNEL' | 'ADMIN')[] = user.role === 'MEDECIN' ? ['MEDECIN'] : ['PERSONNEL', 'ADMIN']
  await loadAuthorizedAppointment(event, id, user, roles)

  const db = useDb()
  await db
    .insert(consultationNotes)
    .values({
      appointmentId: id,
      authorUserId: user.id,
      content,
    })
    .onConflictDoUpdate({
      target: consultationNotes.appointmentId,
      set: { content, authorUserId: user.id, updatedAt: new Date() },
    })

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'consultation_note',
    entityId: id,
    patientId: undefined,
    detail: { appointmentId: id },
  })

  return { ok: true }
})
