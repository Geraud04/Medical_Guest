# Matrice des rôles et permissions

> Source de vérité fonctionnelle. Chaque ligne correspond à une vérification
> **côté serveur** (`server/utils/auth.ts` → `requireUser` / `requireCabinet`) —
> le middleware client n'est qu'un confort de navigation. Rappel : le praticien
> est **propriétaire de son outil** (le client est lui-même médecin) et accède
> donc à la vue de gestion complète.

## Rôles

| Rôle | Description | Session |
|---|---|---|
| `PATIENT` | Personne inscrite qui réserve ses propres rendez-vous | 7 jours |
| `MEDECIN` | Praticien — propriétaire du cabinet | 12 heures |
| `PERSONNEL` | Secrétariat — gestion au nom des patients | 12 heures |
| `ADMIN` | Administration de la plateforme (comptes internes) | 12 heures |

Un compte = un rôle unique. Comptes internes : A2F TOTP disponible (recommandée pour ADMIN), 10 codes de secours.

## Matrice

| Fonction | PATIENT | MEDECIN | PERSONNEL | ADMIN | Route / garde serveur |
|---|:---:|:---:|:---:|:---:|---|
| **Comptes et accès** | | | | | |
| Inscription patient | ✔ | — | — | — | `POST /api/auth/register` |
| Connexion | ✔ | ✔ | ✔ | ✔ | `POST /api/auth/login` (+ A2F si activée) |
| Vérifier son e-mail | ✔ | — | — | — | `GET /api/auth/verify-email` |
| Réinitialiser le mot de passe | ✔ | ✔ | ✔ | ✔ | `POST /api/auth/forgot-password` / `reset-password` |
| Initialiser / confirmer l'A2F | — | ✔ | ✔ | ✔ | `POST /api/auth/mfa/setup`, `mfa/confirm` |
| Voir son profil courant | ✔ | ✔ | ✔ | ✔ | `GET /api/auth/me` |
| Se déconnecter (session révoquée en base) | ✔ | ✔ | ✔ | ✔ | `POST /api/auth/logout` |
| **Rendez-vous** | | | | | |
| Voir les créneaux libres d'un praticien | ✔ | ✔ | ✔ | ✔ (public rate-limité) | `GET /api/availability` |
| Réserver **pour soi** | ✔ | — | — | — | `POST /api/appointments` (patientId forcé au sien) |
| Réserver **au nom d'un patient** | — | — | ✔ | ✔ | `POST /api/appointments` (patientId requis) |
| Voir SES rendez-vous | ✔ | ✔ (les siens) | ✔ (tous) | ✔ (tous) | `GET /api/appointments` |
| Annuler un RDV à venir | ✔ (les siens) | ✔ (les siens) | ✔ (tous) | ✔ (tous) | `POST /api/appointments/[id]/cancel` |
| Reporter un RDV | ✔ (les siens) | ✔ (les siens) | ✔ (tous) | ✔ (tous) | `POST /api/appointments/[id]/reschedule` |
| Marquer effectué / patient absent | — | ✔ (les siens) | ✔ (tous) | ✔ (tous) | `POST /api/appointments/[id]/status` |
| Rédiger / relire la note de consultation | ✔ (lecture, la sienne) | ✔ (écriture, les siens) | ✔ (lecture) | ✔ (lecture) | `notes.get` / `notes.post` |
| Accéder à la salle de visio Jitsi | ✔ (participant) | ✔ (participant) | ✔ (tous) | ✔ (tous) | `GET /api/appointments/[id]/video` |
| **Agenda du praticien** | | | | | |
| Gérer ses horaires hebdomadaires | — | ✔ (les siens) | — | — | `server/api/doctor/schedules.ts` |
| Gérer ses indisponibilités / congés | — | ✔ (les siens) | — | — | `server/api/doctor/timeoffs.ts` |
| Vue agenda jour / semaine | — | ✔ (le sien) | — | — | `GET /api/doctor/agenda` |
| **Espace patient (RGPD)** | | | | | |
| Consulter / mettre à jour sa fiche | ✔ (la sienne) | — | — | — | `server/api/patient/profile.ts` |
| Préférences de notification (rappels, annulations) | ✔ | — | — | — | `PATCH /api/patient/preferences` |
| Exporter ses données (JSON) | ✔ | — | — | — | `GET /api/patient/export` (journalisé) |
| Supprimer / anonymiser son compte | ✔ | — | — | — | `DELETE /api/patient/profile` (journalisé) |
| **Gestion du cabinet** (`requireCabinet` : médecin propriétaire + personnel + admin) | | | | | |
| Tableau de bord d'activité | — | ✔ | ✔ | ✔ | `GET /api/admin/stats` |
| Rechercher tous les RDV / annuler | — | ✔ | ✔ | ✔ | `GET /api/appointments` + `cancel` |
| Consulter les référentiels | — | ✔ | ✔ | ✔ | `GET /api/admin/referentiels` |
| Consulter les journaux (audit, e-mails) | — | ✔ | ✔ | ✔ | `GET /api/admin/journals` |
| Lister les utilisateurs (recherche patients/équipe) | — | ✔ | ✔ | ✔ | `GET /api/admin/users` |
| **Administration réservée** (`requireAdmin`) | | | | | |
| Créer les spécialités / lieux / motifs | — | — | — | ✔ | `POST /api/admin/referentiels` |
| Activer / désactiver un élément de référentiel | — | — | — | ✔ | `PATCH /api/admin/referentiels` |
| Créer un compte interne (médecin, personnel) | — | — | — | ✔ | `POST /api/admin/users` |
| Désactiver / réactiver un compte | — | — | — | ✔ | `PATCH /api/admin/users` |

## Règles transverses

1. **Le serveur est l'autorité** — toute route revérifie la session en base à chaque requête (désactivation = déconnexion immédiate).
2. **CSRF** — toute mutation (POST/PATCH/DELETE) exige le jeton en double soumission (`mg_csrf` + en-tête `x-mg-csrf`).
3. **Limitation de débit persistante** — login (8/15 min), inscription (5/h), reset (5/h), contact (5/h), consultation des créneaux (60/10 min), par IP hachée HMAC.
4. **Anti-énumération** — messages de connexion et de reset identiques que le compte existe ou non.
5. **Journal d'audit** — création/modification/annulation de RDV, connexions, exports et purges RGPD, paiements : tout est tracé (`audit_logs`) avec rôle, action, entité, patient concerné et IP hachée.
6. **Visioconférence** — le nom de salle Jitsi n'est exposé qu'aux participants autorisés, via `GET /api/appointments/[id]/video`.
7. **Quota patient** — 3 RDV futurs actifs maximum ; réservation au moins 2 h à l'avance ; annulation gratuite jusqu'à 24 h (tardive signalée au secrétariat).
