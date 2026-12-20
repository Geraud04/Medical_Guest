/**
 * Formatters FR SSR-sûrs — fuseau du cabinet fixé (jamais l'heure du navigateur),
 * conventions Plume d'Ombres appliquées à Medical Guest.
 */

const TZ = 'Africa/Porto-Novo'

export function formatDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

export function formatTime(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatDateTime(value: string | Date): string {
  return `${formatDate(value)} à ${formatTime(value)}`
}

export function formatShortDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('fr-FR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

/** Montant — XOF sans décimale, autres devises en unité mineure/100. */
export function formatAmount(amountCents: number, currency = 'XOF'): string {
  if (currency === 'XOF') return `${amountCents.toLocaleString('fr-FR')} XOF`
  return `${(amountCents / 100).toFixed(2)} ${currency}`
}

export function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

export function pluralize(count: number, singular: string, pluralForm?: string): string {
  return `${count} ${count <= 1 ? singular : pluralForm ?? `${singular}s`}`
}

export const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  cancelled: 'Annulé',
  completed: 'Effectué',
  no_show: 'Absent',
  rescheduled: 'Reporté',
}

export const STATUS_TONES: Record<string, 'ok' | 'info' | 'warn' | 'danger' | 'neutral'> = {
  pending: 'warn',
  confirmed: 'ok',
  cancelled: 'danger',
  completed: 'info',
  no_show: 'danger',
  rescheduled: 'neutral',
}

export const WEEKDAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

/** Clé de jour locale (fuseau du cabinet) — SSR-sûr. */
export function dayKeyOf(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  const local = new Date(d.getTime() + 60 * 60 * 1000)
  return local.toISOString().slice(0, 10)
}
