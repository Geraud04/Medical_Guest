import { z } from 'zod'

/**
 * Schémas zod partagés — validation systématique des entrées (body, query, params).
 * Messages FR génériques ; jamais l'erreur brute de zod renvoyée au client.
 */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Adresse électronique invalide')
  .max(200, 'Adresse électronique trop longue')

export const passwordSchema = z
  .string()
  .min(12, 'Le mot de passe doit contenir au moins 12 caractères')
  .max(128, 'Mot de passe trop long')
  .refine((v) => !/^(?:password|motdepasse|azerty|qwerty|123456)/i.test(v), {
    message: 'Mot de passe trop courant',
  })

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Trop court')
  .max(80, 'Trop long')
  .regex(/^[\p{L}\p{M}'\-\s]+$/u, 'Caractères non autorisés')

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+0-9\s().-]{6,20}$/, 'Numéro de téléphone invalide')

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ')
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`)
    const now = new Date()
    return !Number.isNaN(d.getTime()) && d.getTime() < now.getTime() && now.getFullYear() - d.getUTCFullYear() < 130
  }, 'Date de naissance invalide')

export const consentSchema = z.literal(true, {
  message: 'Le consentement RGPD est obligatoire pour créer un compte.',
})

export const idParamSchema = z.coerce.number().int().positive('Identifiant invalide')

/** Schéma d'inscription patient. */
export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: nameSchema,
  lastName: nameSchema,
  phone: phoneSchema.optional(),
  birthDate: birthDateSchema.optional(),
  rgpdConsent: consentSchema,
})

/** Schéma de connexion. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Mot de passe requis').max(128),
  totpCode: z.string().trim().max(10).optional(),
})

/** Schéma de réservation. */
export const bookSchema = z.object({
  doctorId: z.coerce.number().int().positive(),
  reasonId: z.coerce.number().int().positive().optional(),
  /** clé de jour locale "YYYY-MM-DD" */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide'),
  /** "HH:MM" locale */
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Heure invalide'),
  mode: z.enum(['in_person', 'video']).default('in_person'),
  note: z.string().trim().max(500).optional(),
})

/** Requête de disponibilités. */
export const availabilityQuerySchema = z.object({
  doctorId: z.coerce.number().int().positive(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide'),
  reasonId: z.coerce.number().int().positive().optional(),
})

/** Fiche patient (par le patient lui-même ou le personnel). */
export const patientProfileSchema = z.object({
  phone: phoneSchema.optional(),
  birthDate: birthDateSchema.optional(),
  gender: z.enum(['femme', 'homme', 'autre']).optional(),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(10).optional(),
  trustedPersonName: z.string().trim().max(120).optional(),
  trustedPersonContact: z.string().trim().max(160).optional(),
  insuranceNumber: z.string().trim().max(60).optional(),
})

/** Message générique — ne jamais exposer les détails zod bruts. */
export function zodMessage(error: z.ZodError): string {
  return error.issues
    .map((issue) => issue.message)
    .filter(Boolean)
    .slice(0, 3)
    .join(' — ')
}
