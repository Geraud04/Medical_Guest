import { eq } from 'drizzle-orm'
import { createError, type H3Event } from 'h3'
import { useDb } from '../database/connection'
import { appointments, patients, users, doctors, specialties, locations, appointmentReasons } from '../database/schema'
import type { AuthUser } from './auth'
import type { UserRole } from '../database/schema'

/**
 * Charge un rendez-vous et vérifie l'autorisation de l'utilisateur :
 * - PATIENT : uniquement ses propres rendez-vous ;
 * - MEDECIN : uniquement les siens ;
 * - PERSONNEL / ADMIN : tous.
 */
export async function loadAuthorizedAppointment(event: H3Event, id: number, user: AuthUser, allowedRoles: UserRole[] = ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN']) {
  if (!allowedRoles.includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Accès réservé.' })
  }

  const db = useDb()
  const rows = await db
    .select({
      appointment: appointments,
      patientUserId: patients.userId,
      patientFirstName: users.firstName,
      patientLastName: users.lastName,
      patientEmail: users.email,
      doctorUserId: doctors.userId,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .where(eq(appointments.id, id))
    .limit(1)

  const row = rows[0]
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Rendez-vous introuvable.' })

  const isOwnerPatient = user.role === 'PATIENT' && row.patientUserId === user.id
  const isOwnerDoctor = user.role === 'MEDECIN' && row.doctorUserId === user.id
  const isStaff = user.role === 'PERSONNEL' || user.role === 'ADMIN'
  if (!isOwnerPatient && !isOwnerDoctor && !isStaff) {
    throw createError({ statusCode: 403, statusMessage: 'Accès réservé.' })
  }

  return row
}

/** Vue enrichie d'un RDV pour l'UI (noms, motif, lieu) — ne jamais exposer les colonnes techniques sensibles. */
export async function loadAppointmentView(id: number) {
  const db = useDb()
  const [view] = await db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      mode: appointments.mode,
      videoRoom: appointments.videoRoom,
      reason: appointmentReasons.label,
      doctorId: doctors.id,
      patientId: patients.id,
    })
    .from(appointments)
    .leftJoin(appointmentReasons, eq(appointmentReasons.id, appointments.reasonId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .where(eq(appointments.id, id))
    .limit(1)
  return view ?? null
}
