/**
 * Règles métier centralisées (décisions du cahier des charges, section 2.3).
 * Toute la logique de réservation s'appuie sur ces constantes — les tests aussi.
 */

/** Délai minimum pour réserver un créneau : 2 heures. */
export const MIN_HOURS_BEFORE_BOOKING = 2

/** Annulation gratuite jusqu'à 24 h avant le rendez-vous. */
export const FREE_CANCELLATION_HOURS = 24

/** Maximum de rendez-vous futurs actifs par patient. */
export const MAX_ACTIVE_APPOINTMENTS_PER_PATIENT = 3

/** Granularité de la grille de créneaux en minutes. */
export const SLOT_GRANULARITY_MINUTES = 15

/** Nombre maximum de jours affichés à la réservation. */
export const BOOKING_WINDOW_DAYS = 30

/** Statuts de rendez-vous considérés comme occupant un créneau. */
export const OCCUPYING_STATUSES = ['pending', 'confirmed'] as const

/** Statuts considérés comme "à venir" pour un patient. */
export const UPCOMING_STATUSES = ['pending', 'confirmed'] as const

/** Seuils d'absences signalées avant alerte au secrétariat (aucune sanction auto). */
export const NO_SHOW_ALERT_THRESHOLD = 2

/** Fenêtre d'envoi des rappels (heures avant le RDV, cron quotidien). */
export const REMINDER_WINDOW_HOURS = 24
