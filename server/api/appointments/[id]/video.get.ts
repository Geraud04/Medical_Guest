import { eq } from 'drizzle-orm'
import { createError } from 'h3'
import { requireUser } from '../../../utils/auth'
import { loadAuthorizedAppointment } from '../../../utils/appointments'
import { useRuntimeConfig } from '#imports'

/**
 * Accès à la salle de téléconsultation Jitsi.
 * Contrôle d'accès strict : uniquement les participants du rendez-vous
 * (patient concerné, praticien concerné, personnel/admin).
 * Le nom de salle est aléatoire et non devinable ; exposé seulement ici.
 */
export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  const id = Number.parseInt(getRouterParam(event, 'id') || '', 10)

  const row = await loadAuthorizedAppointment(event, id, user)
  const appt = row.appointment

  if (appt.mode !== 'video') {
    throw createError({ statusCode: 400, statusMessage: 'Ce rendez-vous n’est pas une téléconsultation.' })
  }
  if (!appt.videoRoom) {
    throw createError({ statusCode: 409, statusMessage: 'La salle de téléconsultation n’est pas encore prête.' })
  }

  const config = useRuntimeConfig()
  const jitsiUrl = (config.public.jitsiUrl as string).replace(/\/$/, '')

  return {
    room: appt.videoRoom,
    url: `${jitsiUrl}/${appt.videoRoom}`,
    startsAt: appt.startsAt,
  }
})
