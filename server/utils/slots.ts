import { and, eq, inArray, lt, gt, sql } from 'drizzle-orm'
import { useDb } from '../database/connection'
import { appointments, doctorSchedules, timeOffs, appointmentReasons, doctors } from '../database/schema'
import { localDateTimeToUtc, formatLocalTime, weekdayOf, addMinutes } from './dates'
import { MIN_HOURS_BEFORE_BOOKING, SLOT_GRANULARITY_MINUTES, OCCUPYING_STATUSES, MAX_ACTIVE_APPOINTMENTS_PER_PATIENT } from './business'
import { createError } from 'h3'

/**
 * Moteur de créneaux et réservation.
 * - Les fonctions pures (testées unitairement) calculent les créneaux d'une journée
 *   à partir des horaires, RDV existants et indisponibilités.
 * - `bookAppointment` insère le RDV dans une transaction protégée par un verrou
 *   d'avis PostgreSQL par médecin : deux réservations simultanées ne peuvent pas
 *   aboutir au même créneau.
 */

export interface SlotInfo {
  /** "HH:MM" locale du cabinet */
  time: string
  /** instant UTC correspondant (ISO) */
  startsAt: string
}

interface PureInput {
  day: string
  durationMinutes: number
  now: Date
  /** horaires du jour : [{startTime: "08:00", endTime: "12:30"}] */
  schedules: { startTime: string; endTime: string }[]
  /** RDV occupant : [{startsAt: Date, endsAt: Date}] */
  busy: { startsAt: Date; endsAt: Date }[]
  /** indisponibilités/congés couvrant */
  blocked: { startsAt: Date; endsAt: Date }[]
}

/** Fonction PURE — calcule les créneaux libres d'une journée. */
export function computeAvailableSlots(input: PureInput): SlotInfo[] {
  const { day, durationMinutes, now, schedules, busy, blocked } = input
  const earliestBookable = new Date(now.getTime() + MIN_HOURS_BEFORE_BOOKING * 3600 * 1000)
  const stepMs = SLOT_GRANULARITY_MINUTES * 60 * 1000
  const durationMs = durationMinutes * 60 * 1000
  const slots: SlotInfo[] = []

  for (const schedule of schedules) {
    let cursor = localDateTimeToUtc(day, schedule.startTime)
    const windowEnd = localDateTimeToUtc(day, schedule.endTime)
    while (cursor.getTime() + durationMs <= windowEnd.getTime()) {
      const endsAt = addMinutes(cursor, durationMinutes)
      const collides = [...busy, ...blocked].some(
        (r) => cursor < r.endsAt && endsAt > r.startsAt,
      )
      if (!collides && cursor >= earliestBookable) {
        slots.push({ time: formatLocalTime(cursor), startsAt: cursor.toISOString() })
      }
      cursor = new Date(cursor.getTime() + stepMs)
    }
  }

  slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  return slots
}

/** Overlap SQL standard : `start < fin_demandée AND fin > début_demandé`. */
export function overlapCondition(startsAt: Date, endsAt: Date) {
  return and(
    lt(appointments.startsAt, endsAt),
    gt(appointments.endsAt, startsAt),
    inArray(appointments.status, [...OCCUPYING_STATUSES]),
  )
}

/** Durée effective du rendez-vous selon le motif (ou défaut du médecin). */
export async function resolveDuration(doctorId: number, reasonId?: number): Promise<number> {
  const db = useDb()
  if (reasonId) {
    const [reason] = await db
      .select({ durationMinutes: appointmentReasons.durationMinutes })
      .from(appointmentReasons)
      .where(and(eq(appointmentReasons.id, reasonId), eq(appointmentReasons.active, true)))
      .limit(1)
    if (reason) return reason.durationMinutes
  }
  const [doctor] = await db
    .select({ defaultDurationMinutes: doctors.defaultDurationMinutes })
    .from(doctors)
    .where(eq(doctors.id, doctorId))
    .limit(1)
  if (!doctor) throw createError({ statusCode: 404, statusMessage: 'Praticien introuvable.' })
  return doctor.defaultDurationMinutes
}

/** Créneaux libres d'un médecin pour un jour donné (requêtes DB + calcul pur). */
export async function getAvailableSlots(doctorId: number, day: string, now: Date = new Date()): Promise<SlotInfo[]> {
  const db = useDb()
  const durationMinutes = await resolveDuration(doctorId)

  const weekday = weekdayOf(localDateTimeToUtc(day, '12:00'))
  const schedules = await db
    .select({ startTime: doctorSchedules.startTime, endTime: doctorSchedules.endTime })
    .from(doctorSchedules)
    .where(and(eq(doctorSchedules.doctorId, doctorId), eq(doctorSchedules.weekday, weekday), eq(doctorSchedules.active, true)))
  if (schedules.length === 0) return []

  const dayStart = localDateTimeToUtc(day, '00:00')
  const dayEnd = localDateTimeToUtc(day, '23:59')

  const busyRows = await db
    .select({ startsAt: appointments.startsAt, endsAt: appointments.endsAt })
    .from(appointments)
    .where(and(eq(appointments.doctorId, doctorId), overlapCondition(dayStart, dayEnd)))

  const blockedRows = await db
    .select({ startsAt: timeOffs.startsAt, endsAt: timeOffs.endsAt })
    .from(timeOffs)
    .where(
      and(
        eq(timeOffs.doctorId, doctorId),
        lt(timeOffs.startsAt, dayEnd),
        gt(timeOffs.endsAt, dayStart),
      ),
    )

  return computeAvailableSlots({
    day,
    durationMinutes,
    now,
    schedules,
    busy: busyRows,
    blocked: blockedRows,
  })
}

export interface BookingInput {
  doctorId: number
  patientId: number
  bookedByUserId: number
  day: string
  /** "HH:MM" locale */
  time: string
  reasonId?: number
  mode: 'in_person' | 'video'
  now?: Date
}

/** Vérifie le plafond de RDV actifs par patient (cahier des charges §2.3). */
export async function assertPatientQuota(patientId: number, now: Date): Promise<void> {
  const db = useDb()
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(appointments)
    .where(
      and(
        eq(appointments.patientId, patientId),
        gt(appointments.startsAt, now),
        inArray(appointments.status, [...OCCUPYING_STATUSES]),
      ),
    )
  if ((row?.count ?? 0) >= MAX_ACTIVE_APPOINTMENTS_PER_PATIENT) {
    throw createError({
      statusCode: 409,
      statusMessage: `Vous avez déjà ${MAX_ACTIVE_APPOINTMENTS_PER_PATIENT} rendez-vous à venir. Annulez ou terminez un rendez-vous avant d'en réserver un autre.`,
    })
  }
}

/**
 * Réservation transactionnelle anti-collision.
 * Le verrou d'avis (`pg_advisory_xact_lock`) sérialise les écritures par médecin :
 * la double réservation est impossible même sous requêtes concurrentes.
 */
export async function bookAppointment(input: BookingInput): Promise<{ id: number; startsAt: Date; endsAt: Date; status: string }> {
  const db = useDb()
  const now = input.now ?? new Date()
  const durationMinutes = await resolveDuration(input.doctorId, input.reasonId)
  const startsAt = localDateTimeToUtc(input.day, input.time)
  const endsAt = addMinutes(startsAt, durationMinutes)

  if (startsAt.getTime() < now.getTime() + MIN_HOURS_BEFORE_BOOKING * 3600 * 1000) {
    throw createError({ statusCode: 422, statusMessage: `Les réservations se font au moins ${MIN_HOURS_BEFORE_BOOKING} heures à l'avance.` })
  }

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${input.doctorId})`)

    // créneau encore libre ?
    const [collision] = await tx
      .select({ id: appointments.id })
      .from(appointments)
      .where(and(eq(appointments.doctorId, input.doctorId), overlapCondition(startsAt, endsAt)))
      .limit(1)
    if (collision) {
      throw createError({ statusCode: 409, statusMessage: 'Ce créneau vient d’être pris. Choisissez-en un autre.' })
    }

    // indisponibilité ?
    const [blocked] = await tx
      .select({ id: timeOffs.id })
      .from(timeOffs)
      .where(and(eq(timeOffs.doctorId, input.doctorId), lt(timeOffs.startsAt, endsAt), gt(timeOffs.endsAt, startsAt)))
      .limit(1)
    if (blocked) {
      throw createError({ statusCode: 409, statusMessage: 'Le praticien est indisponible sur ce créneau.' })
    }

    // le créneau doit appartenir à un horaire ouvert
    const weekday = weekdayOf(startsAt)
    const [schedule] = await tx
      .select({ startTime: doctorSchedules.startTime, endTime: doctorSchedules.endTime })
      .from(doctorSchedules)
      .where(and(eq(doctorSchedules.doctorId, input.doctorId), eq(doctorSchedules.weekday, weekday), eq(doctorSchedules.active, true)))
    if (!schedule || input.time < schedule.startTime || addMinutes(startsAt, durationMinutes) > localDateTimeToUtc(input.day, schedule.endTime)) {
      throw createError({ statusCode: 409, statusMessage: 'Ce créneau n’est pas dans les horaires du praticien.' })
    }

    const [created] = await tx
      .insert(appointments)
      .values({
        doctorId: input.doctorId,
        patientId: input.patientId,
        reasonId: input.reasonId ?? null,
        startsAt,
        endsAt,
        status: 'confirmed',
        mode: input.mode,
        videoRoom: input.mode === 'video' ? randomRoomName() : null,
        bookedByUserId: input.bookedByUserId,
      })
      .returning({ id: appointments.id, startsAt: appointments.startsAt, endsAt: appointments.endsAt, status: appointments.status })

    return created!
  })
}

/** Nom de salle Jitsi non devinable (28 caractères aléatoires). */
export function randomRoomName(): string {
  const alphabet = 'abcdefghijkmnopqrstuvwxyz23456789'
  let name = 'mg-'
  for (let i = 0; i < 28; i++) {
    name += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return name
}
