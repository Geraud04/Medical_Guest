import { parseQuery } from '../utils/parse'
import { availabilityQuerySchema } from '../utils/validation'
import { enforceRateLimit } from '../utils/rate-limit'
import { getAvailableSlots } from '../utils/slots'
import { upcomingDayKeys, dayKey, weekdayOf, localDateTimeToUtc } from '../utils/dates'
import { BOOKING_WINDOW_DAYS } from '../utils/business'
import { and, eq } from 'drizzle-orm'
import { useDb } from '../database/connection'
import { doctors, doctorSchedules, timeOffs } from '../database/schema'

/**
 * Disponibilités publiques d'un praticien — créneaux libres pour un jour donné,
 * plus une vue sommaire des jours ouvrés à venir (fenêtre de réservation).
 * Rate limité (abus/bots) : 60 consultations / 10 min / IP.
 */
export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, 'public-booking')
  const { doctorId, day, reasonId } = parseQuery(event, availabilityQuerySchema)

  const db = useDb()
  const [doctor] = await db
    .select({ id: doctors.id, active: doctors.active })
    .from(doctors)
    .where(and(eq(doctors.id, doctorId), eq(doctors.active, true)))
    .limit(1)
  if (!doctor) {
    throw createError({ statusCode: 404, statusMessage: 'Praticien introuvable.' })
  }

  const slots = await getAvailableSlots(doctorId, day)

  // jours à venir avec horaires ouverts (pour le sélecteur de date)
  const days = upcomingDayKeys(BOOKING_WINDOW_DAYS)
  const weekdayNumbers = days.map((d) => weekdayOf(localDateTimeToUtc(d, '12:00')))
  const openWeekdays = new Set(
    (
      await db
        .selectDistinct({ weekday: doctorSchedules.weekday })
        .from(doctorSchedules)
        .where(and(eq(doctorSchedules.doctorId, doctorId), eq(doctorSchedules.active, true)))
    ).map((r) => r.weekday),
  )
  // jours entièrement bloqués (congés)
  const holidays = await db
    .select({ startsAt: timeOffs.startsAt, endsAt: timeOffs.endsAt })
    .from(timeOffs)
    .where(and(eq(timeOffs.doctorId, doctorId), eq(timeOffs.kind, 'holiday')))

  const openDays = days.filter((d) => {
    if (!openWeekdays.has(weekdayOf(localDateTimeToUtc(d, '12:00')))) return false
    const start = localDateTimeToUtc(d, '00:00')
    const end = localDateTimeToUtc(d, '23:59')
    return !holidays.some((h) => h.startsAt < end && h.endsAt > start)
  })

  return {
    day,
    today: dayKey(new Date()),
    slots,
    openDays: openDays.slice(0, 14),
  }
})
