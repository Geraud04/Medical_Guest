import { and, asc, eq, isNull } from 'drizzle-orm'
import { createError } from 'h3'
import { useDb } from '../../database/connection'
import { doctors, specialties, locations, users, doctorSchedules, appointmentReasons } from '../../database/schema'

/** Fiche publique d'un praticien : profil, spécialité, lieu, horaires hebdo, motifs. */
export default defineEventHandler(async (event) => {
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Identifiant invalide.' })
  }

  const db = useDb()
  const [doctor] = await db
    .select({
      id: doctors.id,
      firstName: users.firstName,
      lastName: users.lastName,
      biography: doctors.biography,
      defaultDurationMinutes: doctors.defaultDurationMinutes,
      consultationFeeCents: doctors.consultationFeeCents,
      currency: doctors.currency,
      specialty: specialties.name,
      specialtyId: specialties.id,
      location: locations.name,
      locationId: locations.id,
      city: locations.city,
      locationPhone: locations.phone,
    })
    .from(doctors)
    .innerJoin(users, eq(users.id, doctors.userId))
    .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .leftJoin(locations, eq(locations.id, doctors.locationId))
    .where(and(eq(doctors.id, id), eq(doctors.active, true), eq(users.status, 'active')))
    .limit(1)

  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Praticien introuvable.' })

  const [schedules, reasons] = await Promise.all([
    db
      .select({ weekday: doctorSchedules.weekday, startTime: doctorSchedules.startTime, endTime: doctorSchedules.endTime })
      .from(doctorSchedules)
      .where(and(eq(doctorSchedules.doctorId, id), eq(doctorSchedules.active, true)))
      .orderBy(asc(doctorSchedules.weekday), asc(doctorSchedules.startTime)),
    db
      .select({ id: appointmentReasons.id, label: appointmentReasons.label, durationMinutes: appointmentReasons.durationMinutes })
      .from(appointmentReasons)
      .where(and(eq(appointmentReasons.active, true), eq(appointmentReasons.specialtyId, doctor.specialtyId!)))
      .orderBy(asc(appointmentReasons.label)),
  ])

  // motifs génériques (sans spécialité) toujours disponibles
  const genericReasons = await db
    .select({ id: appointmentReasons.id, label: appointmentReasons.label, durationMinutes: appointmentReasons.durationMinutes })
    .from(appointmentReasons)
    .where(and(eq(appointmentReasons.active, true), isNull(appointmentReasons.specialtyId)))
    .orderBy(asc(appointmentReasons.label))

  return {
    doctor: {
      ...doctor,
      name: `Dr ${doctor.firstName} ${doctor.lastName}`,
      schedules,
    },
    reasons: dedupeById([...reasons, ...genericReasons]),
  }
})

function dedupeById<T extends { id: number }>(items: T[]): T[] {
  const seen = new Set<number>()
  return items.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}
