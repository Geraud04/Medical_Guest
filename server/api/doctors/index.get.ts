import { and, asc, eq, ilike, or, sql } from 'drizzle-orm'
import { parseQuery } from '../../utils/parse'
import { z } from 'zod'
import { useDb } from '../../database/connection'
import { doctors, specialties, locations, users } from '../../database/schema'

const querySchema = z.object({
  q: z.string().trim().max(80).optional(),
  specialite: z.coerce.number().int().positive().optional(),
  lieu: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  taille: z.coerce.number().int().min(1).max(50).default(12),
})

/** Annuaire public des praticiens actifs — recherche et pagination. */
export default defineEventHandler(async (event) => {
  const { q, specialite, lieu, page, taille } = parseQuery(event, querySchema)
  const db = useDb()

  const conditions = [eq(doctors.active, true), eq(users.status, 'active')]
  if (specialite) conditions.push(eq(doctors.specialtyId, specialite))
  if (lieu) conditions.push(eq(doctors.locationId, lieu))
  if (q) {
    const like = `%${q}%`
    const search = or(
      ilike(users.firstName, like),
      ilike(users.lastName, like),
      ilike(specialties.name, like),
    )
    if (search) conditions.push(search)
  }

  const where = and(...conditions)

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: doctors.id,
        firstName: users.firstName,
        lastName: users.lastName,
        specialty: specialties.name,
        specialtyId: specialties.id,
        location: locations.name,
        locationId: locations.id,
        city: locations.city,
        biography: doctors.biography,
        defaultDurationMinutes: doctors.defaultDurationMinutes,
        consultationFeeCents: doctors.consultationFeeCents,
        currency: doctors.currency,
      })
      .from(doctors)
      .innerJoin(users, eq(users.id, doctors.userId))
      .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
      .leftJoin(locations, eq(locations.id, doctors.locationId))
      .where(where)
      .orderBy(asc(users.lastName), asc(users.firstName))
      .limit(taille)
      .offset((page - 1) * taille),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(doctors)
      .innerJoin(users, eq(users.id, doctors.userId))
      .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
      .where(where),
  ])

  return {
    doctors: rows.map((d) => ({
      ...d,
      name: `Dr ${d.firstName} ${d.lastName}`,
    })),
    total: countRow?.total ?? 0,
    page,
    pageSize: taille,
  }
})
