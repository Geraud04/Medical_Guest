# Cahier des charges — Medical Guest

> Version 1.0 — consolidée le 2026-12-20. Ce document répond aux questions ouvertes de
> `docs/QUESTIONS.md` par des décisions par défaut raisonnables, clairement identifiées.
> Toute décision peut être ajustée par le responsable du projet ; le reste du document
> reste valable.

## 1. Présentation générale

**Medical Guest** est une plateforme web de prise de rendez-vous médicaux destinée à
quatre populations : patients, médecins, personnel administratif (secrétariat) et
administrateurs de la plateforme.

- **Nom de marque** : Medical Guest (défaut, sans logo officiel — charte créée à la
  section 9).
- **Langue principale** : français. Architecture i18n prête (`locales/`), mais seule la
  langue française est livrée en V1.
- **Cible matérielle** : navigateurs modernes (Chrome, Edge, Firefox, Safari), desktop
  et mobile, responsive obligatoire.

## 2. Périmètre fonctionnel

### 2.1 Dans le périmètre de la V1

| Domaine | Contenu |
|---|---|
| Comptes & authentification | Inscription patient, connexion/déconnexion, vérification e-mail, réinitialisation mot de passe, sessions expirables, rôles, comptes internes (médecin, personnel, admin), désactivation de compte |
| Patients | Fiche patient, coordonnées, personnes de confiance, historique de rendez-vous, recherche paginée/filtrée (personnel/admin) |
| Prise de rendez-vous | Recherche par spécialité/professionnel/lieu, créneaux temps réel, motifs de consultation, réservation, annulation avec délai, report, gestion par le personnel au nom du patient |
| Agenda médecin | Horaires hebdomadaires récurrents, indisponibilités, congés, durées par type de consultation, vues jour/semaine/mois |
| Notifications | E-mails : confirmation, rappel J-1, annulation, report ; journal d'envoi ; préférences patient |
| Administration | Tableau de bord, gestion utilisateurs/rôles, médecins, lieux, spécialités, motifs, paramètres, statistiques, journaux d'audit |
| Conformité | RGPD : consentement, mentions légales, politique de confidentialité, export et suppression des données, journal d'accès |
| Sécurité | Sessions chiffrées, hachage de mots de passe, limitation de débit, en-têtes HTTP de sécurité, validation systématique des entrées, journal d'audit |

### 2.2 Hors périmètre V1 (structure prête, activation V2)

- **Paiement en ligne** : non facturé en V1. Modèle de données et structure d'API
  prévus (tables `payments`, hooks idempotents) pour brancher Stripe en V2 après
  validation légale et comptable.
- **Téléconsultation** : non livrée en V1. Le champ `mode` (présentiel/visio) existe
  dès la V1 dans le modèle de rendez-vous ; la salle de visioconférence sera branchée
  en V2 (Jitsi ou équivalent).
- **SMS et notifications push** : interface d'envoi abstraite (`sendEmail`/`sendSms`),
  SMS désactivé faute de fournisseur validé ; activation = configuration d'une clé API.
- **Dossier médical étendu** : V1 limitée au motif, aux notes de consultation (rédigées
  par le médecin uniquement) et à l'historique. Ordonnances, examens et documents
  médicaux : V2.
- **Synchronisation calendriers externes** (Google Agenda/Outlook) : V2, clés prévues
  dans `API_KEYS.md`.
- **Multilingue** : structure prête, contenus V1 en français uniquement.

### 2.3 Règles de réservation (décisions par défaut)

| Règle | Valeur par défaut |
|---|---|
| Prise de RDV | Réservée aux patients inscrits (inscription express possible depuis le parcours de réservation) ; le personnel réserve au nom des patients |
| Délai minimum avant RDV | 2 heures |
| Annulation gratuite | Jusqu'à 24 h avant le rendez-vous ; ensuite l'annulation reste possible mais est signalée |
| Report | = annulation + nouvelle réservation assistée (un seul flux) |
| Patient absent (no-show) | Statut dédié ; après 2 absences sans justificatif le compte est signalé au secrétariat (aucune sanction automatique) |
| RDV simultanés par patient | Maximum 3 rendez-vous futurs actifs |
| RDV récurrents | Non en V1 |
| Urgences | Hors périmètre — message d'orientation vers le 15/112 affiché en permanence |
| Liste d'attente | Non en V1 |
| Motifs interdits | Aucun motif bloquant ; les motifs sont configurables par l'admin |

## 3. Utilisateurs, rôles et droits

Un compte = **un rôle unique** (simplifie l'audit et les permissions). L'administrateur
peut consulter l'ensemble ; le personnel accède aux fonctions de secrétariat.

| Rôle | Peut faire |
|---|---|
| `PATIENT` | Gérer son profil, réserver/annuler/reporter ses RDV, voir son historique, gérer ses préférences de notification, exporter/supprimer ses données |
| `MEDECIN` | Gérer ses horaires/indisponibilités/congés, voir son agenda, gérer ses RDV du jour (terminer, marquer absent), rédiger les notes de consultation de SES patients |
| `PERSONNEL` | Tout le secrétariat : créer/modifier des RDV au nom des patients, gérer la fiche patient, gérer les listes du jour, désactiver un compte patient après validation admin |
| `ADMIN` | Gestion complète : utilisateurs, rôles, médecins, lieux, salles, spécialités, motifs, paramètres, statistiques, journaux d'audit, export autorisés |

Matrice détaillée des permissions : `docs/PERMISSIONS.md` (produit pendant le
développement, testée par les tests de rôle).

La connexion des comptes internes (médecin/personnel/admin) exige un mot de passe
fort ; l'A2F (TOTP) est **préparée** mais optionnelle en V1, obligatoire recommandée
pour ADMIN.

### Durée de session

- Patient : 7 jours glissants, cookie httpOnly + SameSite=Lax, renouvellement à
  l'activité.
- Comptes internes : 12 heures.
- Invalidation immédiate côté serveur à la déconnexion et à la désactivation.

## 4. Modèle de données (vue d'ensemble)

`users` (auth unique) → rôles → profils : `patients`, `doctors` (spécialité, lieu,
biographie), `staff`. Domaine : `specialties`, `locations`, `rooms`, `appointment_reasons`,
`doctor_schedules` (récurrence hebdo), `time_offs` (indispo/congés), `appointments`
(statuts : `pending`, `confirmed`, `cancelled`, `completed`, `no_show`, `rescheduled`),
`consultation_notes`, `notifications_log`, `audit_logs`, `consents`, `sessions`,
`email_tokens` (vérification/reset). Conventions : identifiants entiers auto-incrémentés,
horodatages UTC, suppression douce (désactivation) pour tout ce qui est référencé.

Détail complet : `server/database/schema.ts` (source de vérité) et
`docs/DATA-MODEL.md`.

## 5. Architecture technique

- **Framework** : Nuxt 4 (TypeScript strict), rendu SSR, API serveur Nitro.
- **Base de données** : SQLite en développement et pour les petits déploiements,
  **Drizzle ORM** avec requêtes écrites dans un dialecte portable (migration PostgreSQL
  sans réécriture applicative). Migrations versionnées dans `drizzle/`.
- **Sessions** : cookies chiffrés (secret `NUXT_SESSION_PASSWORD` 32+ caractères),
  httpOnly, SameSite=Lax, secure en production.
- **Validation** : schémas zod sur **toutes** les entrées API (body, query, params).
- **UI** : composants maison accessibles, Tailwind CSS, design system dérivé des
  projets de référence (voir section 9).
- **Tests** : Vitest — unitaires sur les règles métier (génération de créneaux,
  anti-collision, permissions), composants clés, parcours critiques.
- **Déploiement** : Node 20+/VPS ou Docker (Dockerfile fourni), HTTPS obligatoire,
  variables d'environnement selon `docs/API_KEYS.md`.

## 6. Notifications (V1 : e-mail)

| Événement | Modèle | Destinataires |
|---|---|---|
| RDV réservé | `confirmation` | Patient (+ médecin : récap quotidien) |
| Rappel | `reminder-24h` | Patient, à J-1 (tâche planifiée) |
| Annulation | `cancellation` | Patient + médecin |
| Report | `rescheduled` | Patient + médecin |
| RDV terminé / absent | `status-change` | Patient |
| Vérification e-mail / reset | `account` | Utilisateur concerné |

- Fournisseur : SMTP générique ou Resend, sélectionné par variable d'environnement.
  **Sans fournisseur configuré** : mode « capture » — les e-mails sont journalisés en
  base (visible par l'admin) et l'application reste pleinement fonctionnelle.
- Journalisation : table `notifications_log` (destinataire, modèle, statut, erreur).
- Limites : 1 e-mail par événement (pas de relance marketing), désactivation possible
  par le patient pour les rappels uniquement (les confirmations restent obligatoires).

## 7. Conformité RGPD et données de santé

- **Données collectées** : identité, coordonnées, motif de consultation et notes de
  consultation. Aucune donnée bancaire en V1. Analyse d'impact (AIPD) requise avant
  mise en production réelle — modèle fourni en documentation.
- **Responsable de traitement** : l'établissement client (à nommer avant production).
- **Consentement** : case RGPD obligatoire à l'inscription (finalités, conservation,
  droits), horodatée dans `consents`, révocable depuis le compte.
- **Droits des patients** : export JSON/CSV de leurs données, suppression du compte
  (anonymisation des RDV passés conservés pour obligations légales, identification
  supprimée).
- **Durées de conservation (par défaut)** : compte actif = durée de la relation ;
  RDV et notes = 5 ans après le dernier acte ; journaux d'audit = 1 an ; sessions et
  jetons = purge automatique. Paramétrable par l'admin.
- **Transparence** : mentions légales, politique de confidentialité et politique des
  cookies livrées (pages publiques).
- **Journal d'accès** : chaque lecture/écriture de données patient par un rôle interne
  est journalisée (`audit_logs` : qui, quoi, quand, quel patient).

## 8. Sécurité

| Menace | Contre-mesure |
|---|---|
| Fuite de session | Cookie httpOnly + SameSite + secure, secret fort, expiration serveur |
| Mots de passe faibles | Hachage Argon2id, politique minimale 12 caractères, blocage des mots de passe compromis courants |
| Force brute / énumération | Limitation de débit par IP+compte (5 essais/15 min), messages génériques, délais progressifs |
| Injection SQL | Drizzle ORM paramétré exclusivement, zéro SQL concaténé |
| XSS | Échappement Vue par défaut, CSP stricte, sanitisation des notes riches |
| CSRF | SameSite + vérification d'origine sur mutations, double soumission pour formulaires sensibles |
| Abus/bots | Cloudflare Turnstile optionnel sur inscription/contact (clés dans `API_KEYS.md`) |
| Élévation de privilèges | Middleware de rôle côté serveur sur chaque route API + côté page, tests dédiés |
| Fuite de clés | Secrets uniquement en variables d'environnement, jamais côté client |
| Régression | Revue de sécurité avant mise en ligne (checklist livrée) |

En-têtes HTTP : CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
(configurés dans `nuxt.config.ts`).

## 9. Charte graphique (défaut)

- **Ton** : médical professionnel, apaisé, hautement lisible.
- **Couleurs** : primaire bleu médical profond (#16608A famille), accent teal (#2AA7A0),
  fond clair neutre (#F7FAFC), textes ardoise (#102A43), sémantiques standard
  (succès/avertissement/erreur). Mode sombre non prioritaire V1.
- **Typographie** : Inter (titres et corps), tailles fluides, contrastes WCAG 2.1 AA
  minimum.
- **Composants** : bibliothèque maison (boutons, champs, cartes, tableaux, modales,
  toasts, badges de statut, états vides/chargement/erreur, pagination, calendrier
  d'agenda) — dérivée des composants éprouvés des projets de référence Carrelfolio et
  Plume d'Ombres.
- **Accessibilité** : navigation clavier complète, focus visible, `aria-*` sur les
  composants interactifs, cibles tactiles ≥ 44 px, formulaires avec messages d'erreur
  explicites.

## 10. Infrastructure et exploitation

- **Hébergement** : VPS/Docker Node (données chiffrées au repos recommandé, sauvegardes
  quotidiennes chiffrées, restauration testée). Les données de santé doivent rester sur
  un territoire conforme à la réglementation du client (par défaut : UE).
- **Environnements** : `dev` local (SQLite, e-mails capturés), `staging` (recette),
  `production`.
- **Sauvegardes** : dump quotidien automatique + rétention 30 jours ; procédure de
  restauration documentée et testée avant la mise en production.
- **Surveillance** : Sentry (optionnel) + journaux applicatifs structurés + alertes
  disque/service.
- **Retour arrière** : déploiement par images versionnées ; rollback documenté.

## 11. Planning et validation

| Jalon | Contenu |
|---|---|
| J1 — Socle | Structure Nuxt, sécurité de base, base de données, auth, pages d'erreur |
| J2 — Cœur | Parcours de réservation complet, agenda médecin, espace patient |
| J3 — Gestion | Back-office admin/personnel, notifications e-mail, journaux |
| J4 — Conformité & qualité | RGPD, tests, accessibilité, documentation, données de démo |
| J5 — Livraison | Recette, corrections, mise en production, formation |

Les validations maquettes/parcours sont faites par le responsable projet ; le présent
document constitue la base de recette (critères : tous les parcours de la section 2.1
fonctionnels, tests verts, checklist sécurité passée).

## 12. Livrables

1. Code source complet versionné (repo GitHub, commits réguliers).
2. `README.md` français finalisé + `docs/` : cahier des charges (ce document),
   permissions, modèle de données, variables d'environnement, procédures
   d'exploitation (sauvegarde/restauration/déploiement), guides utilisateur patient,
   médecin, personnel et admin.
3. Tests automatisés (règles métier + permissions + parcours critiques).
4. Données de démonstration réalistes (médecins, spécialités, créneaux, patients
  fictifs).
5. Dockerfile et scripts de déploiement.
