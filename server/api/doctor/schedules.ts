import { and, asc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../utils/parse'
import { requireMedecin } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { doctorSchedules, doctors } from '../../database/schema'
import { createError } from 'h3'

const createSchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Heure invalide (HH:MM)'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Heure invalide (HH:MM)'),
}).refine((v) => v.startTime < v.endTime, { message: 'L’heure de fin doit être après l’heure de début.' })

/**
 * Horaires hebdomadaires du praticien connecté.
 * GET : liste. POST : ajoute une plage. DELETE (?id=) : retire une plage.
 */
export default defineEventHandler(async (event) => {
  const user = await requireMedecin(event)
  const db = useDb()

  const [me] = await db.select({ id: doctors.id }).from(doctors).where(eq(doctors.userId, user.id)).limit(1)
  if (!me) throw createError({ statusCode: 404, statusMessage: 'Profil praticien introuvable.' })

  if (event.method === 'GET') {
    const rows = await db
      .select()
      .from(doctorSchedules)
      .where(and(eq(doctorSchedules.doctorId, me.id), eq(doctorSchedules.active, true)))
      .orderBy(asc(doctorSchedules.weekday), asc(doctorSchedules.startTime))
    return { schedules: rows }
  }

  if (event.method === 'POST') {
    const input = await parseBody(event, createSchema)

    const [existing] = await db
      .select({ id: doctorSchedules.id })
      .from(doctorSchedules)
      .where(and(eq(doctorSchedules.doctorId, me.id), eq(doctorSchedules.weekday, input.weekday), eq(doctorSchedules.startTime, input.startTime)))
      .limit(1)
    if (existing) {
      throw createError({ statusCode: 409, statusMessage: 'Une plage horaire commence déjà à cette heure ce jour-là.' })
    }

    const [created] = await db
      .insert(doctorSchedules)
      .values({ doctorId: me.id, weekday: input.weekday, startTime: input.startTime, endTime: input.endTime })
      .returning()

    return { ok: true, schedule: created }
  }

  if (event.method === 'DELETE') {
    const id = Number.parseInt(getQuery(event).id as string || '', 10)
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide.' })
    }
    // suppression douce : un horaire référencé par l'historique n'est jamais détruit
    await db
      .update(doctorSchedules)
      .set({ active: false })
      .where(and(eq(doctorSchedules.id, id), eq(doctorSchedules.doctorId, me.id)))
    return { ok: true }
  }

  throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée.' })
})
