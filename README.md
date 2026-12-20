# Medical Guest

Plateforme web de prise de rendez-vous médicaux — Nuxt 4 · TypeScript · PostgreSQL (Neon) · Drizzle ORM · Tailwind CSS.

## Fonctionnalités (V1)

- **Patients** : inscription avec vérification d'e-mail, réservation en ligne (créneaux temps réels), report/annulation avec règles de délai, historique, préférences de notification, paiement en ligne (FedaPay), téléconsultation (Jitsi), droits RGPD (export, suppression/anonymisation).
- **Médecins** : horaires hebdomadaires, indisponibilités et congés, agenda jour/semaine, notes de consultation, marquage effectué/absent.
- **Secrétariat** : gestion des rendez-vous au nom des patients, annulations, tableau de bord d'activité.
- **Admin** : utilisateurs et rôles, référentiels (spécialités, lieux, motifs), statistiques, journaux d'audit et des e-mails, création de comptes internes.
- **Notifications e-mail** : confirmations, rappels J-1 (cron Vercel), annulations, reports, reçus de paiement — via Brevo (mode « capture » journalisé sans clé).
- **Sécurité** : sessions révocables + CSRF double soumission, bcrypt coût 12, A2F TOTP pour comptes internes, rate limiting persistant (IP hachées), en-têtes CSP/HSTS, validation zod systématique, journal d'audit des accès aux données patient.

## Démarrage rapide

```bash
npm install
cp .env.example .env   # remplir DATABASE_URL (Neon) et NUXT_SESSION_PASSWORD
npm run seed           # données de démonstration (optionnel)
npm run dev
```

L'application tourne sur http://localhost:3000. Sans `BREVO_API_KEY`, les e-mails sont capturés et journalisés (visibles dans Admin → Journaux → E-mails).

### Comptes de démonstration (après `npm run seed`)

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Admin | `admin@medical-guest.dev` | valeur de `ADMIN_PASSWORD` (défaut `Admin-demo-2026!`) |
| Secrétariat | `secretariat@medical-guest.dev` | `Demo-patient-2026!` |
| Médecin | `dr.kponou@medical-guest.dev` | `Demo-patient-2026!` |
| Patient | `patient@medical-guest.dev` | `Demo-patient-2026!` |

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | développement |
| `npm run build` / `npm run preview` | production |
| `npm test` | tests unitaires (créneaux, fuseau, TOTP, crypto) |
| `npm run seed` | données de démonstration (idempotent) |

## Migrations base de données

```bash
npx drizzle-kit generate   # génère le SQL depuis server/database/schema.ts
npx drizzle-kit push       # applique à la base (ou versionne drizzle/*.sql)
```

## Déploiement Vercel + Neon

1. Créer la base sur [neon.tech](https://neon.tech) — branche `main` (production) et branche `dev`.
2. Importer le dépôt sur Vercel (preset Nuxt détecté automatiquement).
3. Configurer les variables d'environnement (voir `.env.example`) : `DATABASE_URL`, `NUXT_SESSION_PASSWORD` (32+ caractères), `NUXT_PUBLIC_APP_URL`, `BREVO_API_KEY`, `EMAIL_FROM`, `FEDAPAY_SECRET_KEY`, `FEDAPAY_WEBHOOK_SECRET`, `CRON_SECRET`.
4. Déclarer le webhook FedaPay sur `https://<domaine>/api/payments/webhook` (endpoint **unique**).
5. Le cron de rappels (`vercel.json`) appelle `/api/cron/reminders` chaque matin — vérifier que `CRON_SECRET` correspond.
6. Exécuter `npm run seed` une fois depuis la branche dev pour peupler les référentiels (ou un compte admin via la console).

## Documentation

- [`docs/CAHIER-DES-CHARGES.md`](docs/CAHIER-DES-CHARGES.md) — périmètre, décisions, conformité RGPD, sécurité
- [`docs/TODO.md`](docs/TODO.md) — plan de travail détaillé original
- [`docs/API_KEYS.md`](docs/API_KEYS.md) — variables d'environnement et secrets
- [`docs/QUESTIONS.md`](docs/QUESTIONS.md) — questions ouvertes (répondues dans le cahier des charges)

## Architecture

```
app/                 # Nuxt 4 : pages, composants (kit UI), layouts, composables
server/
  api/               # routes REST (auth, appointments, doctor, admin, payments, cron)
  database/          # schéma Drizzle (18 tables) + connexion Neon
  middleware/        # en-têtes de sécurité (CSP, HSTS)
  utils/             # auth+CSRF, rate limiting, TOTP, audit, créneaux, Brevo, FedaPay
tests/               # Vitest — moteur de créneaux, dates, TOTP, crypto
docs/                # cahier des charges et documentation projet
```

### Patterns clés (hérités des projets de référence)

- **Réservation anti-collision** : `pg_advisory_xact_lock` par médecin dans une transaction — deux réservations simultanées ne peuvent jamais aboutir au même créneau.
- **Le serveur est l'autorité** : chaque API re-vérifie session + rôle depuis la base ; le middleware client n'est qu'un confort.
- **Vouvoiement, pas d'emoji dans l'UI, pas de lorem** — conventions reprises de Plume d'Ombres, adaptées au thème médical clair.
