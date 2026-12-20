import { and, asc, eq, isNull } from 'drizzle-orm'
import { useDb } from '../database/connection'
import { doctors, specialties, locations, doctorSchedules, appointmentReasons, settings, users } from '../database/schema'

/**
 * Site public d'UN SEUL CABINET — celui du client (le médecin lui-même).
 * Cette route pilote tout le site public : nom du praticien, spécialité,
 * biographie, horaires, lieu, tarifs, motifs de consultation.
 * Le praticien « du cabinet » = le premier praticien actif ; sa présentation
 * est complétée par les paramètres éditables en back-office (clé `cabinet`).
 */
export default defineEventHandler(async () => {
  const db = useDb()

  const [row] = await db
    .select({
      id: doctors.id,
      biography: doctors.biography,
      defaultDurationMinutes: doctors.defaultDurationMinutes,
      consultationFeeCents: doctors.consultationFeeCents,
      currency: doctors.currency,
      registrationNumber: doctors.registrationNumber,
      firstName: users.firstName,
      lastName: users.lastName,
      specialty: specialties.name,
      specialtyDescription: specialties.description,
      locationName: locations.name,
      locationAddress: locations.address,
      locationCity: locations.city,
      locationPhone: locations.phone,
    })
    .from(doctors)
    .innerJoin(users, eq(users.id, doctors.userId))
    .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .leftJoin(locations, eq(locations.id, doctors.locationId))
    .where(and(eq(doctors.active, true), eq(users.status, 'active')))
    .orderBy(asc(doctors.id))
    .limit(1)

  if (!row) {
    return { configured: false }
  }

  const [schedules, reasons, cabinetSettings] = await Promise.all([
    db
      .select({ weekday: doctorSchedules.weekday, startTime: doctorSchedules.startTime, endTime: doctorSchedules.endTime })
      .from(doctorSchedules)
      .where(and(eq(doctorSchedules.doctorId, row.id), eq(doctorSchedules.active, true)))
      .orderBy(asc(doctorSchedules.weekday), asc(doctorSchedules.startTime)),
    db
      .select({ id: appointmentReasons.id, label: appointmentReasons.label, durationMinutes: appointmentReasons.durationMinutes })
      .from(appointmentReasons)
      .where(and(eq(appointmentReasons.active, true), isNull(appointmentReasons.specialtyId)))
      .orderBy(asc(appointmentReasons.label)),
    db.select().from(settings).where(eq(settings.key, 'cabinet')).limit(1),
  ])

  const extra = cabinetSettings[0] ? (JSON.parse(cabinetSettings[0].value) as Record<string, string>) : {}

  return {
    configured: true,
    doctor: {
      id: row.id,
      name: `Dr ${row.firstName} ${row.lastName}`.trim(),
      firstName: row.firstName,
      lastName: row.lastName,
      specialty: row.specialty ?? 'Médecine générale',
      specialtyDescription: row.specialtyDescription ?? null,
      biography: row.biography,
      registrationNumber: row.registrationNumber,
      defaultDurationMinutes: row.defaultDurationMinutes,
      consultationFeeCents: row.consultationFeeCents,
      currency: row.currency,
    },
    location: {
      name: row.locationName ?? null,
      address: row.locationAddress ?? null,
      city: row.locationCity ?? null,
      phone: row.locationPhone ?? null,
    },
    schedules,
    reasons,
    /** complété en back-office par le médecin : accroche, texte de présentation */
    presentation: {
      tagline: extra.tagline ?? null,
      about: extra.about ?? null,
    },
  }
})
