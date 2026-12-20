import { and, asc, eq, gte, lte } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseQuery } from '../../utils/parse'
import { requireMedecin } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { appointments, doctors, patients, users, appointmentReasons } from '../../database/schema'
import { localDateTimeToUtc, dayKey as makeDayKey, upcomingDayKeys, weekdayOf } from '../../utils/dates'

const querySchema = z.object({
  /** "YYYY-MM-DD" — premier jour de la vue */
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** 1 = jour, 7 = semaine, 30 = mois */
  days: z.coerce.number().int().min(1).max(31).default(7),
})

/** Agenda du praticien connecté : RDV de la période avec noms patients. */
export default defineEventHandler(async (event) => {
  const user = await requireMedecin(event)
  const { from, days } = parseQuery(event, querySchema)
  const db = useDb()

  const [me] = await db.select({ id: doctors.id }).from(doctors).where(eq(doctors.userId, user.id)).limit(1)
  if (!me) throw createError({ statusCode: 404, statusMessage: 'Profil praticien introuvable.' })

  const start = localDateTimeToUtc(from, '00:00')
  const lastDay = upcomingDayKeys(days, start).at(-1)!
  const end = localDateTimeToUtc(lastDay, '23:59')

  const rows = await db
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
    })
    .from(appointments)
    .leftJoin(appointmentReasons, eq(appointmentReasons.id, appointments.reasonId))
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .where(and(eq(appointments.doctorId, me.id), gte(appointments.startsAt, start), lte(appointments.startsAt, end)))
    .orderBy(asc(appointments.startsAt))

  // regroupement par jour local pour l'UI
  const byDay = new Map<string, typeof rows>()
  for (const row of rows) {
    const key = makeDayKey(row.startsAt)
    const list = byDay.get(key) ?? []
    list.push(row)
    byDay.set(key, list)
  }

  return {
    from,
    days,
    weekdays: [...byDay.entries()].map(([day, appts]) => ({ day, weekday: weekdayOf(localDateTimeToUtc(day, '12:00')), appointments: appts })),
  }
})
