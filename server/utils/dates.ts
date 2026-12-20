/**
 * Gestion du temps — le cabinet vit dans un fuseau fixe sans changement d'heure.
 * Toutes les dates sont stockées en UTC ; l'affichage et les horaires hebdomadaires
 * sont exprimés dans le fuseau du cabinet.
 */

export const TZ_APP = 'Africa/Porto-Novo' // UTC+1 en permanence (Bénin)
export const TZ_OFFSET_MINUTES = 60

/** Instant UTC vers l'heure « murale » du cabinet (Date naïve en UTC). */
export function utcToLocal(utc: Date): Date {
  return new Date(utc.getTime() + TZ_OFFSET_MINUTES * 60 * 1000)
}

/** Heure « murale » locale vers UTC. */
export function localToUtc(local: Date): Date {
  return new Date(local.getTime() - TZ_OFFSET_MINUTES * 60 * 1000)
}

/** Clé de jour locale "YYYY-MM-DD" (identité du jour dans le fuseau du cabinet). */
export function dayKey(utc: Date): string {
  return utcToLocal(utc).toISOString().slice(0, 10)
}

/** Numéro du jour de semaine local : 0=dimanche … 6=samedi. */
export function weekdayOf(utc: Date): number {
  return utcToLocal(utc).getUTCDay()
}

/**
 * Construit un instant UTC à partir d'une clé de jour locale "YYYY-MM-DD" et
 * d'une heure locale "HH:MM" dans le fuseau du cabinet.
 */
export function localDateTimeToUtc(dayKeyStr: string, hhmm: string): Date {
  const [hours, minutes] = hhmm.split(':').map((v) => Number.parseInt(v, 10))
  const naive = Date.UTC(
    Number.parseInt(dayKeyStr.slice(0, 4), 10),
    Number.parseInt(dayKeyStr.slice(5, 7), 10) - 1,
    Number.parseInt(dayKeyStr.slice(8, 10), 10),
    hours ?? 0,
    minutes ?? 0,
  )
  return new Date(naive - TZ_OFFSET_MINUTES * 60 * 1000)
}

/** "HH:MM" locale depuis un instant UTC. */
export function formatLocalTime(utc: Date): string {
  const local = utcToLocal(utc)
  return `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`
}

/** Formatage FR à fuseau fixe — SSR-sûr (aucune dépendance à l'heure du navigateur). */
export function formatDateTimeFr(utc: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ_APP,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(utc)
}

export function formatDateFr(utc: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ_APP,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(utc)
}

export function formatDateShortFr(utc: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ_APP,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(utc)
}

/** "YYYY-MM-DD" → Date locale midi (manipulation sûre de clés de jour). */
function dayKeyToNoon(key: string): Date {
  return new Date(`${key}T12:00:00.000Z`)
}

/** Liste des N prochains jours (clés locales) à partir d'aujourd'hui, fuseau cabinet. */
export function upcomingDayKeys(count: number, from: Date = new Date()): string[] {
  const keys: string[] = []
  const cursor = dayKeyToNoon(dayKey(from))
  for (let i = 0; i < count; i++) {
    keys.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return keys
}

export function addMinutes(utc: Date, minutes: number): Date {
  return new Date(utc.getTime() + minutes * 60 * 1000)
}

export function addDays(utc: Date, days: number): Date {
  return new Date(utc.getTime() + days * 24 * 3600 * 1000)
}
