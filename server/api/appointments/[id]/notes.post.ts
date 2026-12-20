import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../../utils/parse'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { useDb } from '../../../database/connection'
import { consultationNotes } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'
import { sanitizeHtml, richTextLength, isRichTextEmpty } from '#shared/rich-text'

/**
 * Notes de consultation — écriture réservée au praticien concerné.
 * Le contenu est du HTML SANITISÉ (liste blanche de shared/rich-text.ts,
 * le même nettoyeur que l'éditeur côté client) : jamais de charge utile.
 */
const bodySchema = z.object({
  content: z.string().min(1, 'La note ne peut pas être vide').max(20000, 'Note trop longue'),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['MEDECIN', 'PERSONNEL', 'ADMIN'])
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  const { content } = await parseBody(event, bodySchema)

  // MEDECIN uniquement sur SES rendez-vous ; personnel = lecture seule ailleurs
  const roles: ('MEDECIN' | 'PERSONNEL' | 'ADMIN')[] = user.role === 'MEDECIN' ? ['MEDECIN'] : ['PERSONNEL', 'ADMIN']
  await loadAuthorizedAppointment(event, id, user, roles)

  const html = sanitizeHtml(content)
  if (isRichTextEmpty(html)) {
    throw createError({ statusCode: 400, statusMessage: 'La note est vide après nettoyage.' })
  }
  if (richTextLength(html) > 4000) {
    throw createError({ statusCode: 413, statusMessage: 'La note dépasse 4 000 caractères.' })
  }

  const db = useDb()
  await db
    .insert(consultationNotes)
    .values({
      appointmentId: id,
      authorUserId: user.id,
      content: html,
    })
    .onConflictDoUpdate({
      target: consultationNotes.appointmentId,
      set: { content: html, authorUserId: user.id, updatedAt: new Date() },
    })

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'update',
    entityType: 'consultation_note',
    entityId: id,
    detail: { appointmentId: id, length: richTextLength(html) },
  })

  return { ok: true }
})
