# Variables, clés API et accès nécessaires

> Ne jamais versionner les secrets dans Git. Utiliser les variables d’environnement locales et les secrets du fournisseur d’hébergement.

## Secrets obligatoires selon l’architecture

| Variable | Usage | Obligatoire | À fournir par |
|---|---|---:|---|
| `DATABASE_URL` | Connexion à la base de données | Oui | Administrateur technique / hébergeur |
| `NUXT_SESSION_PASSWORD` | Signature et chiffrement des sessions | Oui | À générer en production |
| `NUXT_PUBLIC_APP_URL` | URL publique de l’application | Oui | Équipe projet |

Générer une valeur longue et aléatoire pour `NUXT_SESSION_PASSWORD`.

## Authentification

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `AUTH_SECRET` | Secret de l’authentification | Oui | À générer |
| `AUTH_TRUSTED_ORIGINS` | Domaines autorisés | Oui | Équipe projet |
| `OAUTH_GOOGLE_CLIENT_ID` | Connexion Google | Optionnel | Console Google Cloud |
| `OAUTH_GOOGLE_CLIENT_SECRET` | Secret Google OAuth | Optionnel | Console Google Cloud |
| `OAUTH_MICROSOFT_CLIENT_ID` | Connexion Microsoft | Optionnel | Microsoft Entra |
| `OAUTH_MICROSOFT_CLIENT_SECRET` | Secret Microsoft OAuth | Optionnel | Microsoft Entra |

## Base de données et stockage

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `SUPABASE_URL` | API Supabase | Selon choix | Supabase |
| `SUPABASE_ANON_KEY` | Clé publique Supabase | Selon choix | Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé serveur privilégiée | Selon choix | Supabase |
| `S3_ENDPOINT` | Point d’accès du stockage | Selon choix | AWS / S3 / compatible |
| `S3_REGION` | Région du stockage | Selon choix | Hébergeur |
| `S3_BUCKET` | Nom du compartiment | Selon choix | Hébergeur |
| `S3_ACCESS_KEY_ID` | Identifiant stockage | Selon choix | Hébergeur |
| `S3_SECRET_ACCESS_KEY` | Secret stockage | Selon choix | Hébergeur |

`SUPABASE_SERVICE_ROLE_KEY` et toute clé ayant des droits serveur ne doivent jamais être envoyées au navigateur.

## E-mails

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `EMAIL_HOST` | Serveur SMTP | Selon choix | Hébergeur e-mail |
| `EMAIL_PORT` | Port SMTP | Selon choix | Hébergeur e-mail |
| `EMAIL_SECURE` | Connexion SMTP sécurisée | Selon choix | Hébergeur e-mail |
| `EMAIL_USER` | Compte SMTP | Selon choix | Hébergeur e-mail |
| `EMAIL_PASSWORD` | Mot de passe SMTP | Selon choix | Hébergeur e-mail |
| `EMAIL_FROM` | Adresse d’expédition | Selon choix | Domaine validé |
| `RESEND_API_KEY` | API Resend alternative | Selon choix | Resend |

## SMS et rappels

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `SMS_PROVIDER_API_KEY` | Envoi de SMS | Optionnel | Twilio, OVH ou autre |
| `SMS_PROVIDER_API_SECRET` | Secret du fournisseur SMS | Optionnel | Fournisseur SMS |
| `SMS_PROVIDER_FROM` | Numéro ou expéditeur SMS | Optionnel | Fournisseur SMS |

## Paiement

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `STRIPE_PUBLIC_KEY` | Identification côté navigateur | Optionnel | Stripe |
| `STRIPE_SECRET_KEY` | API serveur Stripe | Optionnel | Stripe |
| `STRIPE_WEBHOOK_SECRET` | Validation des notifications Stripe | Optionnel | Stripe |

Ne déployer les paiements qu’après validation légale, comptable et technique.

## Téléconsultation

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `VIDEO_API_KEY` | API visioconférence | Optionnel | Jitsi, Twilio Video ou autre |
| `VIDEO_API_SECRET` | Secret visioconférence | Optionnel | Fournisseur vidéo |
| `VIDEO_APP_ID` | Identifiant applicatif vidéo | Optionnel | Fournisseur vidéo |

## Cartographie et géolocalisation

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `GOOGLE_MAPS_API_KEY` | Recherche de lieux ou itinéraires | Optionnel | Google Cloud |
| `MAPBOX_PUBLIC_TOKEN` | Cartographie | Optionnel | Mapbox |

Restreindre les clés publiques par domaine et les clés serveur par adresse IP lorsque possible.

## Surveillance et erreur

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `SENTRY_DSN` | Remontée des erreurs | Recommandé | Sentry |
| `SENTRY_AUTH_TOKEN` | Téléversement des sources | Recommandé | Sentry |
| `ANALYTICS_SITE_ID` | Mesure d’audience | Optionnel | Solution validée RGPD |

## Captcha et protection

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `TURNSTILE_SITE_KEY` | Vérification côté navigateur | Optionnel | Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | Vérification côté serveur | Optionnel | Cloudflare Turnstile |

## Calendrier externe

| Variable | Usage | Obligatoire | Fournisseur à choisir |
|---|---|---:|---|
| `GOOGLE_CALENDAR_CLIENT_ID` | Synchronisation Google Agenda | Optionnel | Google Cloud |
| `GOOGLE_CALENDAR_CLIENT_SECRET` | Secret Google Agenda | Optionnel | Google Cloud |
| `MICROSOFT_CALENDAR_CLIENT_ID` | Synchronisation Outlook | Optionnel | Microsoft Entra |
| `MICROSOFT_CALENDAR_CLIENT_SECRET` | Secret Outlook | Optionnel | Microsoft Entra |

## Fichier local recommandé

Créer `.env` à la racine à partir de ce modèle :

```env
NUXT_PUBLIC_APP_URL=http://localhost:3000
NUXT_SESSION_PASSWORD=CHANGE_ME
DATABASE_URL=CHANGE_ME
AUTH_SECRET=CHANGE_ME
EMAIL_FROM=CHANGE_ME
SENTRY_DSN=
```

Ne pas ajouter `.env` au dépôt Git.
