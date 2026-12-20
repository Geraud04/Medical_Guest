import { and, asc, desc, eq, gt, lt, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { z } from 'zod'
import { parseQuery } from '../../utils/parse'
import { requireUser } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { appointments, patients, doctors, users, appointmentReasons, specialties } from '../../database/schema'

const doctorUsers = alias(users, 'doctor_users')

const querySchema = z.object({
  /** upcoming | past | all */
  when: z.enum(['upcoming', 'past', 'all']).default('upcoming'),
  page: z.coerce.number().int().min(1).default(1),
  taille: z.coerce.number().int().min(1).max(50).default(20),
  /** personnel : recherche par nom patient */
  q: z.string().trim().max(80).optional(),
  /** personnel : filtrer par praticien */
  doctorId: z.coerce.number().int().positive().optional(),
})

/**
 * Liste des rendez-vous selon le rôle :
 * - PATIENT : ses rendez-vous uniquement ;
 * - MEDECIN : son agenda (recherche par patient possible) ;
 * - PERSONNEL/ADMIN : tous (filtres + recherche).
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const { when, page, taille, q, doctorId } = parseQuery(event, querySchema)
  const db = useDb()
  const now = new Date()

  const conditions = []
  if (when === 'upcoming') conditions.push(gt(appointments.startsAt, now))
  if (when === 'past') conditions.push(lt(appointments.startsAt, now))

  if (user.role === 'PATIENT') {
    const [me] = await db.select({ id: patients.id }).from(patients).where(eq(patients.userId, user.id)).limit(1)
    conditions.push(eq(appointments.patientId, me?.id ?? -1))
  } else if (user.role === 'MEDECIN') {
    const [mine] = await db.select({ id: doctors.id }).from(doctors).where(eq(doctors.userId, user.id)).limit(1)
    conditions.push(eq(appointments.doctorId, mine?.id ?? -1))
  } else if (doctorId) {
    conditions.push(eq(appointments.doctorId, doctorId))
  }

  if (q && user.role !== 'PATIENT') {
    const like = `%${q}%`
    const search = or(sql`${users.firstName} ilike ${like}`, sql`${users.lastName} ilike ${like}`)
    if (search) conditions.push(sql`exists (
      select 1 from ${patients}
      join ${users} on ${users.id} = ${patients.userId}
      where ${patients.id} = ${appointments.patientId} and ${search}
    )`)
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        id: appointments.id,
        startsAt: appointments.startsAt,
        endsAt: appointments.endsAt,
        status: appointments.status,
        mode: appointments.mode,
        videoRoom: appointments.videoRoom,
        reason: appointmentReasons.label,
        patientId: patients.id,
        patientFirstName: users.firstName,
        patientLastName: users.lastName,
        doctorId: doctors.id,
        doctorFirstName: doctorUsers.firstName,
        doctorLastName: doctorUsers.lastName,
        specialty: specialties.name,
      })
      .from(appointments)
      .leftJoin(appointmentReasons, eq(appointmentReasons.id, appointments.reasonId))
      .innerJoin(patients, eq(patients.id, appointments.patientId))
      .innerJoin(users, eq(users.id, patients.userId))
      .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
      .innerJoin(doctorUsers, eq(doctorUsers.id, doctors.userId))
      .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
      .where(where)
      .orderBy(when === 'past' ? desc(appointments.startsAt) : asc(appointments.startsAt))
      .limit(taille)
      .offset((page - 1) * taille),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(appointments)
      .innerJoin(patients, eq(patients.id, appointments.patientId))
      .innerJoin(users, eq(users.id, patients.userId))
      .where(where),
  ])

  return { appointments: rows, total: countRow?.total ?? 0, page, pageSize: taille }
})
