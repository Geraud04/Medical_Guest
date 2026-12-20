import { and, sql, eq, gt, gte, inArray } from 'drizzle-orm'
import { requirePersonnel } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { appointments, users, patients, doctors, payments, notificationsLog } from '../../database/schema'
import { OCCUPYING_STATUSES } from '../../utils/business'

/** Tableau de bord personnel/admin : indicateurs d'activité du jour et globaux. */
export default defineEventHandler(async (event) => {
  await requirePersonnel(event)
  const db = useDb()
  const now = new Date()
  const startOfToday = new Date(new Date(now.toISOString().slice(0, 10)).getTime())

  const [
    [todayCount],
    [upcomingCount],
    [patientCount],
    [doctorCount],
    [noShowCount],
    [paidSum],
    [pendingPayments],
    [emailsSent],
  ] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(gte(appointments.startsAt, startOfToday)),
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(and(gt(appointments.startsAt, now), inArray(appointments.status, [...OCCUPYING_STATUSES]))),
    db.select({ n: sql<number>`count(*)::int` }).from(patients),
    db.select({ n: sql<number>`count(*)::int` }).from(doctors).where(eq(doctors.active, true)),
    db.select({ n: sql<number>`count(*)::int` }).from(appointments).where(eq(appointments.status, 'no_show')),
    db.select({ total: sql<number>`coalesce(sum(${payments.amountCents}), 0)::int` }).from(payments).where(eq(payments.status, 'paid')),
    db.select({ n: sql<number>`count(*)::int` }).from(payments).where(eq(payments.status, 'pending')),
    db.select({ n: sql<number>`count(*)::int` }).from(notificationsLog).where(eq(notificationsLog.status, 'sent')),
  ])

  return {
    todayAppointments: todayCount?.n ?? 0,
    upcomingAppointments: upcomingCount?.n ?? 0,
    patients: patientCount?.n ?? 0,
    activeDoctors: doctorCount?.n ?? 0,
    noShows: noShowCount?.n ?? 0,
    paidTotalCents: paidSum?.total ?? 0,
    pendingPayments: pendingPayments?.n ?? 0,
    emailsSent: emailsSent?.n ?? 0,
  }
})
