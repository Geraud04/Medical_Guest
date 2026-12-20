/**
 * Données de démonstration — Medical Guest (CABINET UNIQUE).
 * Usage : node --env-file=.env --import tsx scripts/seed.ts
 * Idempotent : peut être relancé sans dupliquer (upserts).
 * ADMIN_PASSWORD (env) : mot de passe du compte admin créé.
 *
 * Concept : le site est celui d'UN médecin (le client). Il n'y a qu'un
 * praticien, un lieu, et une présentation de cabinet éditable en back-office.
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
    .values([{ name: 'Médecine générale', description: 'Suivi de santé général, certificats, vaccins.' }])
    .onConflictDoNothing()
    .returning()
  const generaliste = specialtyRows[0] ?? (await db.select().from(schema.specialties).where(eq(schema.specialties.name, 'Médecine générale')))[0]!

  const [location] = await db
    .insert(schema.locations)
    .values({
      name: 'Cabinet médical',
      address: 'Avenue Steinmetz',
      city: 'Cotonou',
      phone: '+229 21 00 00 01',
    })
    .onConflictDoNothing()
    .returning()
  const lieu = location ?? (await db.select().from(schema.locations).where(eq(schema.locations.name, 'Cabinet médical')))[0]!

  console.log('→ Motifs de consultation…')
  await db
    .insert(schema.appointmentReasons)
    .values([
      { label: 'Consultation générale', durationMinutes: 30 },
      { label: 'Consultation de suivi', durationMinutes: 20 },
      { label: 'Première consultation', durationMinutes: 45 },
      { label: 'Contrôle de tension', durationMinutes: 15 },
      { label: 'Certificat médical', durationMinutes: 15 },
      { label: 'Vaccination', durationMinutes: 15 },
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
  void admin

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

  console.log('→ Le médecin du cabinet (LE client)…')
  const [doctorUser] = await db
    .insert(schema.users)
    .values({
      email: 'dr.kponou@medical-guest.dev',
      passwordHash: demoPassword,
      role: 'MEDECIN',
      firstName: 'Rachidi',
      lastName: 'Kponou',
      emailVerifiedAt: new Date(),
    })
    .onConflictDoUpdate({ target: schema.users.email, set: { role: 'MEDECIN' } })
    .returning()

  const [existingDoctor] = await db.select().from(schema.doctors).where(eq(schema.doctors.userId, doctorUser!.id)).limit(1)
  let doctorId: number
  if (existingDoctor) {
    await db
      .update(schema.doctors)
      .set({
        specialtyId: generaliste.id,
        locationId: lieu.id,
        biography:
          'Médecin généraliste depuis 15 ans, j\'accompagne les familles du quartier pour les soins courants, le suivi des maladies chroniques (tension, diabète), les certificats médicaux et la vaccination. Consultation sur rendez-vous, à l\'heure.',
        registrationNumber: 'RB-012345',
        defaultDurationMinutes: 30,
        consultationFeeCents: 5000,
        active: true,
      })
      .where(eq(schema.doctors.id, existingDoctor.id))
    doctorId = existingDoctor.id
  } else {
    const [created] = await db
      .insert(schema.doctors)
      .values({
        userId: doctorUser!.id,
        specialtyId: generaliste.id,
        locationId: lieu.id,
        biography:
          'Médecin généraliste depuis 15 ans, j\'accompagne les familles du quartier pour les soins courants, le suivi des maladies chroniques (tension, diabète), les certificats médicaux et la vaccination. Consultation sur rendez-vous, à l\'heure.',
        registrationNumber: 'RB-012345',
        defaultDurationMinutes: 30,
        consultationFeeCents: 5000,
      })
      .returning()
    doctorId = created!.id
  }

  // horaires hebdo : lun/mer matin + après-midi, ven matin
  const schedules = [
    { weekday: 1, startTime: '08:00', endTime: '12:00' },
    { weekday: 1, startTime: '15:00', endTime: '18:00' },
    { weekday: 3, startTime: '08:00', endTime: '12:00' },
    { weekday: 3, startTime: '15:00', endTime: '18:00' },
    { weekday: 5, startTime: '08:00', endTime: '14:00' },
  ]
  await db.insert(schema.doctorSchedules).values(schedules.map((s) => ({ ...s, doctorId }))).onConflictDoNothing()

  // présentation du cabinet (éditable par le médecin dans Référentiels → Cabinet)
  await db
    .insert(schema.settings)
    .values({
      key: 'cabinet',
      value: JSON.stringify({
        tagline: 'Médecine générale de proximité, à l\'heure et sans files d\'attente',
        about:
          'Le cabinet accueille les adultes comme les enfants pour les soins du quotidien : consultations, suivis de maladies chroniques, certificats, vaccinations et petites urgences du jour. Les rendez-vous se prennent en ligne en deux minutes ; vous êtes reçu à l\'heure convenue.',
      }),
    })
    .onConflictDoUpdate({ target: schema.settings.key, set: { updatedAt: new Date() } })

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
  console.log(`✔ Terminé — ${count} praticien(s) en base (concept : cabinet unique).`)
  console.log('  Médecin (le client) : dr.kponou@medical-guest.dev')
  console.log('  Secrétariat :        secretariat@medical-guest.dev')
  console.log('  Admin :              admin@medical-guest.dev')
  console.log('  Patient démo :       patient@medical-guest.dev')
  console.log(`  Mot de passe admin : ${adminPassword} (variable ADMIN_PASSWORD)`)
  console.log('  Mot de passe démo autres comptes : Demo-patient-2026!')
  await sqlClient.end()
}

main().catch(async (error) => {
  console.error('✖ Échec du seed :', error)
  await sqlClient.end()
  process.exit(1)
})
