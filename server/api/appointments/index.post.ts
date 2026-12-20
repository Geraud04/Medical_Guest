import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { createError } from 'h3'
import { parseBody } from '../../utils/parse'
import { bookSchema } from '../../utils/validation'
import { requireUser } from '../../utils/auth'
import { bookAppointment, assertPatientQuota } from '../../utils/slots'
import { useDb } from '../../database/connection'
import { appointments, patients, doctors, users, specialties, locations, appointmentReasons } from '../../database/schema'
import { logAudit } from '../../utils/audit'
import { sendEmail, renderConfirmation } from '../../utils/email'
import { useRuntimeConfig } from '#imports'

const bodySchema = bookSchema.extend({
  /** requis uniquement pour le personnel/admin (RDV au nom du patient) */
  patientId: z.coerce.number().int().positive().optional(),
})

/**
 * Réservation d'un rendez-vous.
 * - PATIENT : pour lui-même (patientId déduit de son compte, non fiable autrement).
 * - PERSONNEL/ADMIN : pour n'importe quel patient (patientId requis).
 * Anti-collision transactionnelle, quota patient, e-mail de confirmation.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event, ['PATIENT', 'PERSONNEL', 'ADMIN'])
  const input = await parseBody(event, bodySchema)
  const db = useDb()

  // résolution du patient concerné
  let patientId: number
  if (user.role === 'PATIENT') {
    const [me] = await db.select({ id: patients.id }).from(patients).where(eq(patients.userId, user.id)).limit(1)
    if (!me) throw createError({ statusCode: 400, statusMessage: 'Profil patient introuvable.' })
    patientId = me.id
  } else {
    if (!input.patientId) {
      throw createError({ statusCode: 400, statusMessage: 'Identifiant du patient requis pour réserver au nom d’un patient.' })
    }
    const [target] = await db
      .select({ id: patients.id, status: users.status })
      .from(patients)
      .innerJoin(users, eq(users.id, patients.userId))
      .where(eq(patients.id, input.patientId))
      .limit(1)
    if (!target || target.status !== 'active') {
      throw createError({ statusCode: 404, statusMessage: 'Patient introuvable ou compte inactif.' })
    }
    patientId = target.id
  }

  // praticien actif obligatoire
  const [doctor] = await db
    .select({ id: doctors.id, active: doctors.active })
    .from(doctors)
    .where(eq(doctors.id, input.doctorId))
    .limit(1)
  if (!doctor || !doctor.active) {
    throw createError({ statusCode: 404, statusMessage: 'Praticien introuvable.' })
  }

  // quota de RDV actifs (le personnel passe outre le plafond patient)
  if (user.role === 'PATIENT') {
    await assertPatientQuota(patientId, new Date())
  }

  // le créneau demandé doit figurer dans les disponibilités (double contrôle)
  const slots = await bookAppointment({
    doctorId: input.doctorId,
    patientId,
    bookedByUserId: user.id,
    day: input.day,
    time: input.time,
    reasonId: input.reasonId,
    mode: input.mode,
  })

  await logAudit({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'create',
    entityType: 'appointment',
    entityId: slots.id,
    patientId,
    detail: { doctorId: input.doctorId, day: input.day, time: input.time, mode: input.mode },
  })

  // e-mail de confirmation (au patient concerné)
  const [info] = await db
    .select({
      patientFirstName: users.firstName,
      patientEmail: users.email,
      doctorFirstName: users.firstName,
      doctorLastName: users.lastName,
      specialty: specialties.name,
      location: locations.name,
      reason: appointmentReasons.label,
    })
    .from(appointments)
    .innerJoin(patients, eq(patients.id, appointments.patientId))
    .innerJoin(users, eq(users.id, patients.userId))
    .innerJoin(doctors, eq(doctors.id, appointments.doctorId))
    .leftJoin(specialties, eq(specialties.id, doctors.specialtyId))
    .leftJoin(locations, eq(locations.id, doctors.locationId))
    .leftJoin(appointmentReasons, eq(appointmentReasons.id, appointments.reasonId))
    .where(eq(appointments.id, slots.id))
    .limit(1)

  // le praticien a un autre compte : récupérer son nom via une seconde requête ciblée
  const [doctorUser] = await db
    .select({ firstName: users.firstName, lastName: users.lastName })
    .from(doctors)
    .innerJoin(users, eq(users.id, doctors.userId))
    .where(eq(doctors.id, input.doctorId))
    .limit(1)

  if (info && doctorUser) {
    const config = useRuntimeConfig()
    const content = renderConfirmation({
      patientName: info.patientFirstName,
      doctorName: `Dr ${doctorUser.firstName} ${doctorUser.lastName}`,
      specialty: info.specialty ?? undefined,
      location: info.location ?? undefined,
      startsAt: slots.startsAt,
      mode: input.mode,
      manageUrl: `${config.public.appUrl}/mes-rendez-vous`,
    })
    await sendEmail({
      to: info.patientEmail,
      toName: info.patientFirstName,
      template: 'confirmation',
      subject: content.subject,
      html: content.html,
      userId: user.id,
      appointmentId: slots.id,
    })
  }

  return { ok: true, appointment: slots }
})
