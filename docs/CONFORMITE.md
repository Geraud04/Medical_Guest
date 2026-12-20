# Conformité au cahier des charges original — état au 2026-12-20

> Référence : `CAHIER-DES-CHARGES-ORIGINAL.md` (client : Dr KOTIN Wesmer).
> Évaluation honnête, module par module, avec pondération par effort estimé.

## Verdict global : **~25 %** du cahier des charges réel

Les **fondations techniques sont solides** (socle, sécurité, audit — phases 3-4 du
cahier : ~80 %) mais le **cœur métier médical** (modules 3 à 8 : dossier permanent,
consultations/prescriptions, gynécologie, obstétrique, accouchements, domicile) est
encore à construire. Une part notable du travail déjà produit (réservation en ligne
publique, téléconsultation, FedaPay, e-mails Brevo) est **en avance sur le
périmètre V1** du cahier — elle servira les évolutions (section 11) mais ne compte
pas dans la conformité V1.

## Matrice détaillée

| Domaine (cahier) | Poids effort | Conformité | Ce qui existe | Ce qui manque |
|---|---:|---:|---|---|
| **Phase 2 — Conception** | 8 % | 20 % | Schéma Drizzle/Neon opérationnel (users, sessions, audit, RDV, notifications) | Modèle des 11 modules : dossier médical, consultations, grossesses, accouchements, domicile, facturation |
| **Phase 3 — Socle** | 7 % | 90 % | Nuxt 4 initialisé, Neon connecté (postgres.js, SSL), environnements, Dockerfile, Vercel | — (écart à valider : TypeScript au lieu de JavaScript, voir écarts) |
| **Phase 4 — Sécurité** | 10 % | 75 % | Auth sécurisée (bcrypt 12, sessions révocables, CSRF, rate limiting persistant, A2F TOTP, audit horodaté + IP hachées, HTTPS Vercel) | 7 profils du cabinet (actuellement 4 rôles génériques), permissions fines par module, historique des connexions exposé |
| **Phase 5 — Patients et dossiers** | 15 % | 20 % | Table patients (liée aux comptes — à refondre), fiche administrative, recherche paginée, export RGPD | Patients SANS compte (registre cabinet), identifiant permanent MG-AAAA-NNNNN, contrôle doublons, antécédents/allergies, dossier permanent à 7 rubriques, documents médicaux (stockage privé) |
| **Phase 6 — Activités médicales** | 22 % | 8 % | Consultations basiques (motif + notes texte riche TipTap sanitisé) | Consultations structurées (constantes, examen clinique, diagnostic, compte rendu, clôture), prescriptions, ordonnances, demandes d'examens, module gynécologie complet, module obstétrique complet (grossesses successives, CPN, AG/DPA, échos, Doppler, fœtus multiples) |
| **Phase 7 — Maternité** | 12 % | 0 % | — | Admissions, travail, accouchements (mode, césarienne, intervenants), nouveau-nés (Apgar, poids…), suites de couches, sorties, hospitalisations |
| **Phase 8 — Domicile** | 7 % | 0 % | — | Types de prestations, planification, affectation professionnel, statuts, comptes rendus, facturation |
| **Phase 9 — Gestion (compta + rapports)** | 10 % | 15 % | Stats basiques, table paiements (V1 booking), devise XOF partielle | Factures multi-paiements partiels, solde recalculé, reçus, créances, dépenses, journal recettes/dépenses, corrections tracées, rapports filtrables, export PDF/Excel |
| **Phase 10 — Validation** | 6 % | 20 % | Tests vitest (créneaux, fuseau, TOTP, crypto), build validé | Tests des 13 critères de recette, sauvegardes testées, données fictives complètes |
| **Phase 11 — Déploiement** | 3 % | 40 % | Vercel + Neon prêts, docs exploitation | Vérifications APDP, formation, procédures incidents |

**Calcul pondéré** : (8×20 + 7×90 + 10×75 + 15×20 + 22×8 + 12×0 + 7×0 + 10×15 + 6×20 + 3×40) / 100
= (1,6 + 6,3 + 7,5 + 3,0 + 1,76 + 0 + 0 + 1,5 + 1,2 + 1,2) = **24,1 % ≈ 25 %**

## Écarts techniques à faire valider par le client

| Écart | Cahier des charges | Réalisé | Recommandation |
|---|---|---|---|
| Langage | « Nuxt.js avec JavaScript » | **TypeScript** (sur-ensemble de JS) | Garder TS : même exécution, moins d'erreurs, exigence 4.3 « validation » renforcée. Faire valider. |
| Bibliothèque UI | « Vue.js, Tailwind CSS **et PrimeVue** » | Tailwind CSS + composants maison (design Carrelfolio) + TipTap + vue-draggable-plus | Garder les composants maison (cohérence visuelle, déjà testés) OU introduire PrimeVue pour les tableaux/formulaires complexes. Décision client. |
| Réservation en ligne publique | Non demandée en V1 | Construite (accueil public, /prendre-rendez-vous, FedaPay, Brevo, Jitsi) | Options : (a) masquer en attendant l'évolutivité « paiements électroniques / téléconsultation avancée », (b) garder comme vitrine du cabinet. Décision client. |
| Devise | XOF | XOF dans les tables de paiement | Généraliser le format XOF partout (comptabilité) |

## Ce qui compte HORS périmètre V1 mais déjà produit (valeur pour section 11 « Évolutivité »)

- Réservation en ligne avec créneaux temps réel et anti-collision transactionnel.
- Paiement électronique FedaPay (webhook unique idempotent, réconciliation) — correspond à « Paiements électroniques automatisés » (§11).
- Téléconsultation Jitsi — correspond à « Téléconsultation vidéo avancée » (§11).
- Notifications e-mail Brevo (rappels, confirmations) + cron Vercel.
- Design system complet (fenêtres signature, spotlight/tilt, reveal, thème sombre/clair), éditeur TipTap sanitisé, drag & drop.
