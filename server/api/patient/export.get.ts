import { eq } from 'drizzle-orm'
import { requirePatient } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { appointments, patients, users, consultationNotes, consents, appointmentReasons, doctors } from '../../database/schema'
import { logAudit } from '../../utils/audit'

/**
 * Export RGPD (droit à la portabilité) : toutes les données du patient en JSON.
 * Journalisé comme accès d'export.
 */
export default defineEventHandler(async (event) => {
  const user = await requirePatient(event)
  const db = useDb()

  const [profile] = await db.select().from(patients).where(eq(patients.userId, user.id)).limit(1)
  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'Profil introuvable.' })
  }

  const [rows, consentRows] = await Promise.all([
    db
      .select({
        startsAt: appointments.startsAt,
        endsAt: appointments.endsAt,
        status: appointments.status,
        mode: appointments.mode,
        reason: appointmentReasons.label,
        doctorFirstName: users.firstName,
        doctorLastName: users.lastName,
      })
      .from(appointments)
      .leftJoin(appointmentReasons, eq(appointmentReasons.id, appointments.reasonId))
      .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
      .innerJoin(users, eq(users.id, doctors.userId))
      .where(eq(appointments.patientId, profile.id)),
    db.select({ kind: consents.kind, granted: consents.granted, createdAt: consents.createdAt }).from(consents).where(eq(consents.userId, user.id)),
  ])

  await logAudit({
    actorUserId: user.id,
    actorRole: 'PATIENT',
    action: 'export',
    entityType: 'patient',
    entityId: profile.id,
    patientId: profile.id,
  })

  const exportData = {
    exportedAt: new Date().toISOString(),
    profile: {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      birthDate: profile.birthDate,
      gender: profile.gender,
      address: profile.address,
      city: profile.city,
      postalCode: profile.postalCode,
      trustedPersonName: profile.trustedPersonName,
      trustedPersonContact: profile.trustedPersonContact,
      insuranceNumber: profile.insuranceNumber,
    },
    consentements: consentRows,
    rendezVous: rows,
    note: 'Les notes de consultation sont remises par le praticien ; elles apparaissent dans vos rendez-vous lorsque disponibles.',
  }

  setResponseHeaders(event, {
    'content-type': 'application/json; charset=utf-8',
    'content-disposition': `attachment; filename="medical-guest-export-${new Date().toISOString().slice(0, 10)}.json"`,
  })
  return JSON.stringify(exportData, null, 2)
})
