/**
 * Données de démonstration — Medical Guest.
 * Usage : node --env-file=.env --import tsx scripts/seed.ts
 * Idempotent : peut être relancé sans dupliquer (upserts).
 * ADMIN_PASSWORD (env) : mot de passe du compte admin créé.
 */
import { eq, sql } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../server/database/schema'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL manquant — vérifiez le fichier .env')
  process.exit(1)
}
if (!process.env.NUXT_SESSION_PASSWORD || process.env.NUXT_SESSION_PASSWORD.length < 32) {
  console.error('NUXT_SESSION_PASSWORD manquant ou trop court (32+ caractères)')
  process.exit(1)
}

const isLocal = /@localhost|@127\.0\.0\.1|sslmode=disable/.test(url)
const sqlClient = postgres(url, { ssl: isLocal ? false : 'require', max: 1, prepare: false })
const db = drizzle(sqlClient, { schema })

async function main() {
  console.log('→ Référentiels…')
  const specialtyRows = await db
    .insert(schema.specialties)
    .values([
      { name: 'Médecine générale', description: 'Suivi de santé général, certificats, vaccins.' },
      { name: 'Cardiologie', description: 'Cœur et vaisseaux.' },
      { name: 'Dermatologie', description: 'Peau, cheveux et ongles.' },
      { name: 'Pédiatrie', description: 'Santé des enfants.' },
      { name: 'Gynécologie', description: 'Suivi gynécologique.' },
      { name: 'Ophtalmologie', description: 'Vision et yeux.' },
    ])
    .onConflictDoNothing()
    .returning()
  const allSpecialties = specialtyRows.length > 0 ? specialtyRows : await db.select().from(schema.specialties)
  const spec = (name: string) => allSpecialties.find((s) => s.name === name)!

  const locationRows = await db
    .insert(schema.locations)
    .values([
      { name: 'Cabinet central', address: 'Avenue Steinmetz', city: 'Cotonou', phone: '+229 21 00 00 01' },
      { name: 'Antenne Haie Vive', address: 'Rue de la Marina', city: 'Cotonou', phone: '+229 21 00 00 02' },
    ])
    .onConflictDoNothing()
    .returning()
  const allLocations = locationRows.length > 0 ? locationRows : await db.select().from(schema.locations)
  const loc = (name: string) => allLocations.find((l) => l.name === name)!

  console.log('→ Motifs de consultation…')
  await db
    .insert(schema.appointmentReasons)
    .values([
      { label: 'Consultation générale', durationMinutes: 30 },
      { label: 'Consultation de suivi', durationMinutes: 20 },
      { label: 'Première consultation', durationMinutes: 45 },
      { label: 'Contrôle de tension', durationMinutes: 15 },
    ])
    .onConflictDoNothing()

  console.log('→ Comptes…')
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin-demo-2026!'
  const demoPassword = await bcrypt.hash('Demo-patient-2026!', 12)

  const [admin] = await db
    .insert(schema.users)
    .values({
      email: 'admin@medical-guest.dev',
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: 'ADMIN',
      firstName: 'Adèle',
      lastName: 'Administratrice',
      emailVerifiedAt: new Date(),
    })
    .onConflictDoUpdate({ target: schema.users.email, set: { role: 'ADMIN' } })
    .returning()

  const [secretary] = await db
    .insert(schema.users)
    .values({
      email: 'secretariat@medical-guest.dev',
      passwordHash: demoPassword,
      role: 'PERSONNEL',
      firstName: 'Séraphine',
      lastName: 'Dossou',
      emailVerifiedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning()
  void secretary

  const doctorDefs = [
    { email: 'dr.kponou@medical-guest.dev', firstName: 'Rachidi', lastName: 'Kponou', specialty: 'Médecine générale', location: 'Cabinet central', fee: 5000, bio: 'Médecin généraliste, 15 ans d\'expérience en soins primaires et médecine du travail.' },
    { email: 'dr.adjovi@medical-guest.dev', firstName: 'Mireille', lastName: 'Adjovi', specialty: 'Cardiologie', location: 'Cabinet central', fee: 12000, bio: 'Cardiologue, spécialiste des bilans cardiovasculaires et du suivi de l\'hypertension.' },
    { email: 'dr.dossou@medical-guest.dev', firstName: 'Kossi', lastName: 'Dossou', specialty: 'Dermatologie', location: 'Antenne Haie Vive', fee: 10000, bio: 'Dermatologue, acné, eczéma et dépistage des grains de beauté.' },
    { email: 'dr.agnon@medical-guest.dev', firstName: 'Claire', lastName: 'Agnon', specialty: 'Pédiatrie', location: 'Antenne Haie Vive', fee: 8000, bio: 'Pédiatre, suivi des nourrissons et des enfants, vaccination.' },
  ]

  for (const [index, def] of doctorDefs.entries()) {
    const [user] = await db
      .insert(schema.users)
      .values({
        email: def.email,
        passwordHash: demoPassword,
        role: 'MEDECIN',
        firstName: def.firstName,
        lastName: def.lastName,
        emailVerifiedAt: new Date(),
      })
      .onConflictDoUpdate({ target: schema.users.email, set: { role: 'MEDECIN' } })
      .returning()

    const [doctor] = await db
      .insert(schema.doctors)
      .values({
        userId: user!.id,
        specialtyId: spec(def.specialty).id,
        locationId: loc(def.location).id,
        biography: def.bio,
        defaultDurationMinutes: 30,
        consultationFeeCents: def.fee,
      })
      .onConflictDoNothing()
      .returning()

    if (doctor) {
      // horaires hebdo variés
      const schedules = index % 2 === 0
        ? [
            { weekday: 1, startTime: '08:00', endTime: '12:00' },
            { weekday: 1, startTime: '15:00', endTime: '18:00' },
            { weekday: 3, startTime: '08:00', endTime: '12:00' },
            { weekday: 5, startTime: '08:00', endTime: '14:00' },
          ]
        : [
            { weekday: 2, startTime: '09:00', endTime: '13:00' },
            { weekday: 4, startTime: '09:00', endTime: '13:00' },
            { weekday: 6, startTime: '09:00', endTime: '12:00' },
          ]
      await db.insert(schema.doctorSchedules).values(schedules.map((s) => ({ ...s, doctorId: doctor.id }))).onConflictDoNothing()
    }
  }

  console.log('→ Patient de démonstration…')
  const [patientUser] = await db
    .insert(schema.users)
    .values({
      email: 'patient@medical-guest.dev',
      passwordHash: demoPassword,
      role: 'PATIENT',
      firstName: 'Prisca',
      lastName: 'Houngbo',
      phone: '+229 97 00 00 00',
      emailVerifiedAt: new Date(),
    })
    .onConflictDoNothing()
    .returning()
  if (patientUser) {
    await db.insert(schema.patients).values({
      userId: patientUser.id,
      birthDate: '1993-04-12',
      gender: 'femme',
      city: 'Cotonou',
    })
    await db.insert(schema.consents).values({ userId: patientUser.id, kind: 'rgpd_signup', granted: true })
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.doctors)
  console.log(`✔ Terminé — ${count} praticien(s) en base.`)
  console.log('  Admin :        admin@medical-guest.dev')
  console.log('  Secrétariat :  secretariat@medical-guest.dev')
  console.log('  Médecin :      dr.kponou@medical-guest.dev')
  console.log('  Patient :      patient@medical-guest.dev')
  console.log(`  Mot de passe admin : ${adminPassword} (variable ADMIN_PASSWORD)`)
  console.log('  Mot de passe démo autres comptes : Demo-patient-2026!')
  await sqlClient.end()
}

main().catch(async (error) => {
  console.error('✖ Échec du seed :', error)
  await sqlClient.end()
  process.exit(1)
})
