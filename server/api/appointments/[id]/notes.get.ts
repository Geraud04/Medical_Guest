import { eq } from 'drizzle-orm'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { useDb } from '../../../database/connection'
import { consultationNotes, users } from '../../../database/schema'

/** Lecture d'une note de consultation — praticien concerné, personnel, ou patient concerné. */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)

  await loadAuthorizedAppointment(event, id, user)

  const db = useDb()
  const [note] = await db
    .select({ content: consultationNotes.content, updatedAt: consultationNotes.updatedAt })
    .from(consultationNotes)
    .where(eq(consultationNotes.appointmentId, id))
    .limit(1)

  return { note: note ?? null }
})
