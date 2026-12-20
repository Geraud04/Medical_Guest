import { pgTable, text, integer, boolean, serial, timestamp, index, uniqueIndex, type AnyPgColumn } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

/**
 * Schéma PostgreSQL (Neon) — Drizzle ORM.
 * Toutes les dates sont stockées en `timestamptz` (UTC) et manipulées en JS Date.
 * L'affichage se fait dans le fuseau du cabinet (constante TZ_APP).
 * Migrations additives uniquement (jamais de DROP de données).
 */

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()

/* ------------------------------------------------------------------ */
/* Utilisateurs et authentification                                    */
/* ------------------------------------------------------------------ */

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  /** PATIENT | MEDECIN | PERSONNEL | ADMIN */
  role: text('role').notNull().default('PATIENT'),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phone: text('phone'),
  /** active | disabled */
  status: text('status').notNull().default('active'),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  totpSecret: text('totp_secret'), // chiffré AES-256-GCM au repos (voir server/utils/crypto.ts)
  totpEnabled: boolean('totp_enabled').notNull().default(false),
  /** 10 codes de secours, hachés sha256 (JSON) — usage unique */
  recoveryCodes: text('recovery_codes'),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  failedLoginCount: integer('failed_login_count').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex('users_email_unique').on(t.email),
  index('users_role_idx').on(t.role),
])

export const loginAttempts = pgTable('login_attempts', {
  /** HMAC-SHA256 de l'IP — aucune IP brute en base */
  ipHash: text('ip_hash').notNull(),
  /** login | register | reset | contact | booking-public */
  purpose: text('purpose').notNull().default('login'),
  attempts: integer('attempts').notNull().default(0),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex('login_attempts_ip_purpose_unique').on(t.ipHash, t.purpose)])

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // identifiant aléatoire 32 octets
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ipHash: text('ip_hash'),
  userAgent: text('user_agent'),
  createdAt: createdAt(),
}, (t) => [index('sessions_user_idx').on(t.userId)])

export const emailTokens = pgTable('email_tokens', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  /** verify_email | reset_password */
  purpose: text('purpose').notNull(),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  index('email_tokens_user_purpose_idx').on(t.userId, t.purpose),
  uniqueIndex('email_tokens_hash_unique').on(t.tokenHash),
])

export const consents = pgTable('consents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  /** rgpd_signup | privacy_update | … */
  kind: text('kind').notNull(),
  granted: boolean('granted').notNull().default(true),
  ipHash: text('ip_hash'),
  createdAt: createdAt(),
}, (t) => [index('consents_user_idx').on(t.userId)])

/* ------------------------------------------------------------------ */
/* Profils                                                             */
/* ------------------------------------------------------------------ */

export const patients = pgTable('patients', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  birthDate: text('birth_date'), // date civile YYYY-MM-DD
  gender: text('gender'),
  address: text('address'),
  city: text('city'),
  postalCode: text('postal_code'),
  /** Personne de confiance / aidant (nom + contact libres) */
  trustedPersonName: text('trusted_person_name'),
  trustedPersonContact: text('trusted_person_contact'),
  insuranceNumber: text('insurance_number'),
  notes: text('notes'), // notes administratives, jamais médicales
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex('patients_user_unique').on(t.userId)])

export const specialties = pgTable('specialties', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('specialties_name_unique').on(t.name)])

export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  address: text('address'),
  city: text('city'),
  phone: text('phone'),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('locations_name_unique').on(t.name)])

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  locationId: integer('location_id').notNull().references(() => locations.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('rooms_location_name_unique').on(t.locationId, t.name)])

export const doctors = pgTable('doctors', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  specialtyId: integer('specialty_id').references(() => specialties.id, { onDelete: 'set null' }),
  locationId: integer('location_id').references(() => locations.id, { onDelete: 'set null' }),
  registrationNumber: text('registration_number'),
  biography: text('biography'),
  /** consultation par défaut en minutes */
  defaultDurationMinutes: integer('default_duration_minutes').notNull().default(30),
  /** tarif de consultation en centimes (FedaPay) — null = gratuit/non facturé */
  consultationFeeCents: integer('consultation_fee_cents'),
  currency: text('currency').notNull().default('XOF'),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex('doctors_user_unique').on(t.userId),
  index('doctors_specialty_idx').on(t.specialtyId),
])

/* ------------------------------------------------------------------ */
/* Agenda                                                              */
/* ------------------------------------------------------------------ */

/** Récurrence hebdomadaire des horaires de travail d'un médecin. */
export const doctorSchedules = pgTable('doctor_schedules', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id').notNull().references(() => doctors.id, { onDelete: 'cascade' }),
  /** 0=dimanche … 6=samedi */
  weekday: integer('weekday').notNull(),
  /** "HH:MM" heure locale du cabinet */
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  roomId: integer('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [
  index('schedules_doctor_idx').on(t.doctorId),
  uniqueIndex('schedules_doctor_slot_unique').on(t.doctorId, t.weekday, t.startTime),
])

/** Indisponibilités ponctuelles et congés (bloquent tout le créneau couvert). */
export const timeOffs = pgTable('time_offs', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id').notNull().references(() => doctors.id, { onDelete: 'cascade' }),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  /** unavailable | holiday */
  kind: text('kind').notNull().default('unavailable'),
  reason: text('reason'),
  createdAt: createdAt(),
}, (t) => [index('time_offs_doctor_idx').on(t.doctorId, t.startsAt)])

/** Motifs de consultation configurables, avec durée propre. */
export const appointmentReasons = pgTable('appointment_reasons', {
  id: serial('id').primaryKey(),
  label: text('label').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(30),
  /** spécialité null = motif générique pour tous */
  specialtyId: integer('specialty_id').references(() => specialties.id, { onDelete: 'set null' }),
  /** ordre d'affichage (glisser-déposer dans l'admin) */
  sortOrder: integer('sort_order').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [uniqueIndex('reasons_label_unique').on(t.label)])

/* ------------------------------------------------------------------ */
/* Rendez-vous                                                         */
/* ------------------------------------------------------------------ */

export const appointments = pgTable('appointments', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id').notNull().references(() => doctors.id, { onDelete: 'restrict' }),
  patientId: integer('patient_id').notNull().references(() => patients.id, { onDelete: 'restrict' }),
  reasonId: integer('reason_id').references(() => appointmentReasons.id, { onDelete: 'set null' }),
  roomId: integer('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  /** pending | confirmed | cancelled | completed | no_show | rescheduled */
  status: text('status').notNull().default('confirmed'),
  /** in_person | video */
  mode: text('mode').notNull().default('in_person'),
  /** salle Jitsi : nom aléatoire non devinable, exposé aux participants uniquement */
  videoRoom: text('video_room'),
  /** qui a créé : patient lui-même ou personnel */
  bookedByUserId: integer('booked_by_user_id').notNull().references(() => users.id),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  cancellationReason: text('cancellation_reason'),
  /** RDV d'origine si report (chaînage) */
  rescheduledFromId: integer('rescheduled_from_id').references((): AnyPgColumn => appointments.id, { onDelete: 'set null' }),
  /** note interne de no-show/absence (traçabilité) */
  staffNote: text('staff_note'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index('appointments_doctor_start_idx').on(t.doctorId, t.startsAt),
  index('appointments_patient_idx').on(t.patientId),
  index('appointments_status_idx').on(t.status),
])

export const consultationNotes = pgTable('consultation_notes', {
  id: serial('id').primaryKey(),
  appointmentId: integer('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
  authorUserId: integer('author_user_id').notNull().references(() => users.id),
  /** texte simple, jamais de HTML */
  content: text('content').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex('notes_appointment_unique').on(t.appointmentId)])

/* ------------------------------------------------------------------ */
/* Paiements (FedaPay — webhook unique idempotent)                     */
/* ------------------------------------------------------------------ */

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  appointmentId: integer('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
  /** montant en unité mineure (centimes / XOF entier) */
  amountCents: integer('amount_cents').notNull(),
  currency: text('currency').notNull().default('XOF'),
  /** pending | paid | refunded | failed */
  status: text('status').notNull().default('pending'),
  provider: text('provider').notNull().default('fedapay'),
  /** transaction FedaPay */
  providerRef: text('provider_ref'),
  /** clé d'idempotence du webhook */
  idempotencyKey: text('idempotency_key').notNull(),
  /** dernier événement webhook reçu (diagnostic) */
  lastEvent: text('last_event'),
  reconciledAt: timestamp('reconciled_at', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex('payments_idempotency_unique').on(t.idempotencyKey),
  index('payments_status_idx').on(t.status),
  index('payments_appointment_idx').on(t.appointmentId),
])

/* ------------------------------------------------------------------ */
/* Notifications et journal                                            */
/* ------------------------------------------------------------------ */

export const notificationPreferences = pgTable('notification_preferences', {
  userId: integer('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  /** les confirmations restent toujours envoyées */
  remindersEnabled: boolean('reminders_enabled').notNull().default(true),
  cancellationsEnabled: boolean('cancellations_enabled').notNull().default(true),
  updatedAt: updatedAt(),
})

export const notificationsLog = pgTable('notifications_log', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  email: text('email').notNull(),
  /** confirmation | reminder-24h | cancellation | rescheduled | status-change | account | payment-receipt */
  template: text('template').notNull(),
  subject: text('subject').notNull(),
  /** sent | captured (mode dev) | failed */
  status: text('status').notNull().default('captured'),
  error: text('error'),
  appointmentId: integer('appointment_id').references(() => appointments.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [
  index('notifications_user_idx').on(t.userId),
  index('notifications_status_idx').on(t.status),
])

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  /** PATIENT | MEDECIN | PERSONNEL | ADMIN | SYSTEM */
  actorRole: text('actor_role').notNull().default('SYSTEM'),
  /** read | create | update | delete | login | logout | export | purge */
  action: text('action').notNull(),
  /** entité concernée : appointment | patient | user | settings | … */
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  /** patient dont on touche les données (traçabilité des accès internes) */
  patientId: integer('patient_id'),
  detail: text('detail'), // JSON court, sans donnée sensible
  ipHash: text('ip_hash'),
  createdAt: createdAt(),
}, (t) => [
  index('audit_actor_idx').on(t.actorUserId),
  index('audit_patient_idx').on(t.patientId),
  index('audit_entity_idx').on(t.entityType, t.entityId),
  index('audit_created_idx').on(t.createdAt),
])

/* ------------------------------------------------------------------ */
/* Paramètres globaux (éditables par l'admin)                          */
/* ------------------------------------------------------------------ */

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: updatedAt(),
})

/* Types inférés — à utiliser partout dans l'application */
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Patient = typeof patients.$inferSelect
export type Doctor = typeof doctors.$inferSelect
export type Appointment = typeof appointments.$inferSelect
export type Specialty = typeof specialties.$inferSelect
export type Location = typeof locations.$inferSelect
export type Payment = typeof payments.$inferSelect
export type AuditLog = typeof auditLogs.$inferSelect

export const USER_ROLES = ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'rescheduled'] as const
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number]
