import { and, asc, eq, gte, lte, or } from 'drizzle-orm'
import { z } from 'zod'
import { createError, getQuery } from 'h3'
import { parseBody } from '../../utils/parse'
import { requireMedecin } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { timeOffs, doctors } from '../../database/schema'
import { localDateTimeToUtc } from '../../utils/dates'

const createSchema = z.object({
  /** clés de jour locales "YYYY-MM-DD" */
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kind: z.enum(['unavailable', 'holiday']).default('unavailable'),
  reason: z.string().trim().max(200).optional(),
}).refine((v) => v.from <= v.to, { message: 'La date de fin doit être après la date de début.' })

/**
 * Indisponibilités et congés du praticien connecté.
 * GET : liste à venir. POST : bloque une période. DELETE (?id=) : retire.
 */
export default defineEventHandler(async (event) => {
  const user = await requireMedecin(event)
  const db = useDb()

  const [me] = await db.select({ id: doctors.id }).from(doctors).where(eq(doctors.userId, user.id)).limit(1)
  if (!me) throw createError({ statusCode: 404, statusMessage: 'Profil praticien introuvable.' })

  if (event.method === 'GET') {
    const rows = await db
      .select()
      .from(timeOffs)
      .where(and(eq(timeOffs.doctorId, me.id), gte(timeOffs.endsAt, new Date())))
      .orderBy(asc(timeOffs.startsAt))
    return { timeOffs: rows }
  }

  if (event.method === 'POST') {
    const input = await parseBody(event, createSchema)
    const startsAt = localDateTimeToUtc(input.from, '00:00')
    const endsAt = localDateTimeToUtc(input.to, '23:59')

    const [created] = await db
      .insert(timeOffs)
      .values({
        doctorId: me.id,
        startsAt,
        endsAt,
        kind: input.kind,
        reason: input.reason?.slice(0, 200) ?? null,
      })
      .returning()

    return { ok: true, timeOff: created }
  }

  if (event.method === 'DELETE') {
    const id = Number.parseInt(getQuery(event).id as string || '', 10)
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide.' })
    }
    await db.delete(timeOffs).where(and(eq(timeOffs.id, id), eq(timeOffs.doctorId, me.id)))
    return { ok: true }
  }

  throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée.' })
})
