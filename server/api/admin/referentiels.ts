import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { createError, getQuery } from 'h3'
import { parseBody } from '../../utils/parse'
import { requireCabinet, requireAdmin } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { specialties, locations, appointmentReasons } from '../../database/schema'
import { logAudit } from '../../utils/audit'

/**
 * Référentiels (consultation : tout le cabinet ; modifications : admin).
 * GET : tout lister. POST : créer. PATCH : activer/désactiver.
 * Les motifs sont triés par `sortOrder` (glisser-déposer dans l'admin).
 */
const postSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('specialite'),
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(300).optional(),
  }),
  z.object({
    type: z.literal('lieu'),
    name: z.string().trim().min(2).max(80),
    address: z.string().trim().max(200).optional(),
    city: z.string().trim().max(100).optional(),
    phone: z.string().trim().max(20).optional(),
  }),
  z.object({
    type: z.literal('motif'),
    label: z.string().trim().min(2).max(120),
    durationMinutes: z.coerce.number().int().min(5).max(240).default(30),
    specialtyId: z.coerce.number().int().positive().optional(),
  }),
])

export default defineEventHandler(async (event) => {
  // consultation : tout le cabinet ; modifications : admin uniquement
  if (event.method === 'GET') await requireCabinet(event)
  else await requireAdmin(event)

  if (event.method === 'GET') {
    const db = useDb()
    const [specialtyRows, locationRows, reasonRows] = await Promise.all([
      db.select().from(specialties).orderBy(specialties.name),
      db.select().from(locations).orderBy(locations.name),
      db.select().from(appointmentReasons).orderBy(sql`${appointmentReasons.sortOrder} asc, ${appointmentReasons.label} asc`),
    ])
    return { specialties: specialtyRows, locations: locationRows, reasons: reasonRows }
  }

  if (event.method === 'POST') {
    const admin = await requireAdmin(event)
    const input = await parseBody(event, postSchema)
    const db = useDb()

    if (input.type === 'specialite') {
      const [created] = await db.insert(specialties).values({ name: input.name, description: input.description ?? null }).onConflictDoNothing().returning()
      if (!created) throw createError({ statusCode: 409, statusMessage: 'Cette spécialité existe déjà.' })
      await logAudit({ actorUserId: admin.id, actorRole: 'ADMIN', action: 'create', entityType: 'specialty', entityId: created.id })
      return { ok: true, specialty: created }
    }
    if (input.type === 'lieu') {
      const [created] = await db.insert(locations).values({
        name: input.name,
        address: input.address ?? null,
        city: input.city ?? null,
        phone: input.phone ?? null,
      }).onConflictDoNothing().returning()
      if (!created) throw createError({ statusCode: 409, statusMessage: 'Ce lieu existe déjà.' })
      await logAudit({ actorUserId: admin.id, actorRole: 'ADMIN', action: 'create', entityType: 'location', entityId: created.id })
      return { ok: true, location: created }
    }
    const [maxRow] = await db.select({ max: sql<number>`coalesce(max(${appointmentReasons.sortOrder}), 0)::int` }).from(appointmentReasons)
    const [created] = await db.insert(appointmentReasons).values({
      label: input.label,
      durationMinutes: input.durationMinutes,
      specialtyId: input.specialtyId ?? null,
      sortOrder: (maxRow?.max ?? 0) + 1,
    }).onConflictDoNothing().returning()
    if (!created) throw createError({ statusCode: 409, statusMessage: 'Ce motif existe déjà.' })
    await logAudit({ actorUserId: admin.id, actorRole: 'ADMIN', action: 'create', entityType: 'appointment_reason', entityId: created.id })
    return { ok: true, reason: created }
  }

  if (event.method === 'PATCH') {
    const admin = await requireAdmin(event)
    const query = getQuery(event)
    const type = String(query.type || '')
    const id = Number.parseInt(String(query.id || ''), 10)
    const { active } = await parseBody(event, z.object({ active: z.boolean() }))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide.' })
    }
    const db = useDb()
    if (type === 'specialite') {
      await db.update(specialties).set({ active }).where(eq(specialties.id, id))
    } else if (type === 'lieu') {
      await db.update(locations).set({ active }).where(eq(locations.id, id))
    } else if (type === 'motif') {
      await db.update(appointmentReasons).set({ active }).where(eq(appointmentReasons.id, id))
    } else {
      throw createError({ statusCode: 400, statusMessage: 'Type inconnu.' })
    }
    await logAudit({ actorUserId: admin.id, actorRole: 'ADMIN', action: 'update', entityType: `referentiel_${type}`, entityId: id, detail: { active } })
    return { ok: true }
  }

  throw createError({ statusCode: 405, statusMessage: 'Méthode non autorisée.' })
})
