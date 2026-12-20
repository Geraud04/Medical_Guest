# TODO détaillée — MedicalGest (selon le cahier des charges client)

> Source de vérité : `CAHIER-DES-CHARGES-ORIGINAL.md` (Dr KOTIN Wesmer — cabinet
> unique, Bénin, gynéco-obstétrique, soins à domicile, 7 profils, XOF).
> Conformité globale au 2026-12-20 : **≈ 25 %** — voir `CONFORMITE.md`.
> **Décisions D1-D4 verrouillées le 2026-12-20** — voir `DECISIONS.md` :
> TypeScript conservé · composants maison (pas de PrimeVue) · site public de
> réservation conservé · documents via abstraction de stockage (R2 recommandé,
> driver local en dev, choix final à valider par le client).
>
> Légende : `[x]` fait · `[~]` partiel à finir · `[ ]` à faire · `[D]` décision client
> requise avant exécution.

---

## Phase 0 — Décisions ✅ VERROUILLÉES (registre : `DECISIONS.md`)

- [x] **D1** Langage : TypeScript conservé (sur-ensemble de JavaScript — à faire valider au client en recette).
- [x] **D2** Interface : composants maison (pas de PrimeVue). PrimeVue réévalué uniquement si besoin aux rapports (module 10).
- [x] **D3** Site public de réservation : conservé comme vitrine du cabinet ; l'interne reste l'outil principal ; registre cabinet = référence (patients avec OU sans compte).
- [x] **D4** Stockage documents : abstraction `server/utils/storage.ts` immédiate (driver `local` en dev, driver `s3` en prod) ; **Cloudflare R2 recommandé** (egress gratuit, URLs signées) — proposition à faire valider par le client avant données réelles.
- [ ] Valider avec le client les 7 profils et leurs permissions exactes (matrice `PERMISSIONS.md` à reprendre).

## Phase 1 — Cadrage ✅ (presque terminé)

- [x] Cahier des charges reçu, relu et archivé (`CAHIER-DES-CHARGES-ORIGINAL.md`).
- [x] Analyse d'écart et conformité chiffrée (`CONFORMITE.md`).
- [ ] Parcours utilisateurs validés pour les 7 profils (secrétaire, sage-femme, infirmier, ASH, comptable…).
- [ ] Listes de valeurs métier validées par le médecin : motifs de consultation, types d'examen, catégories de dépenses, types de prestation à domicile.

## Phase 2 — Conception (modèle de données + maquettes)

### Modèle de données (schema.ts) — refonte vers les 11 modules
- [~] `patients` : **refondre** — registre du cabinet SANS compte utilisateur ; identifiant permanent `MG-AAAA-NNNNN` (séquence annuelle, jamais réutilisée) ; nom, prénoms, sexe, date de naissance, téléphone(s), adresse, personne à contacter en cas d'urgence ; statut actif/archivé ; contrôle anti-doublons (normalisation nom+naissance+téléphone).
- [ ] `patient_identifiers` ou colonne dédiée : génération transactionnelle de l'identifiant permanent.
- [ ] `medical_records` : dossier permanent 1-1 patient (résumés par rubrique).
- [ ] `medical_history` : antécédents (médicaux, chirurgicaux, familiaux, gynéco, obstétricaux) — type, description, date, auteur.
- [ ] `allergies` : substance, sévérité, réaction.
- [ ] `habitual_treatments` : traitements habituels.
- [ ] `consultations` : patient, professionnel, date/heure, **type** (générale | gynécologique | prénatale), motif, interrogatoire (texte riche sanitisé), observations, **constantes** (TA systolique/diastolique, pouls, T°, poids, taille, SpO2…), examen clinique, diagnostic, compte rendu, statut (brouillon → clôturée, non modifiable après clôture sans correction tracée), lien grossesse optionnel.
- [ ] `prescriptions` + `prescription_items` (médicament, posologie, durée) ; ordonnance imprimable/PDF.
- [ ] `exam_requests` : demandes d'examens (type, urgence, statut, résultats).
- [ ] `gynecology_profiles` : cycles menstruels, contraception (méthode, début), troubles.
- [ ] `pregnancies` : épisode obstétrical distinct — DDR, datation de référence (DDR | écho | validée par médecin), date de référence, **DPA calculée**, mode de conception, type (unique/multiple), nb fœtus, statut (en cours → accouchée/interrompue), issue.
- [ ] `prenatal_visits` (CPN) : grossesse, date, âge gestationnel calculé, motif, symptômes ; surveillance maternelle (TA, poids, hauteur utérine, œdèmes, bandelette urinaire) ; surveillance fœtale (BCF, présentation, mouvements actifs) ; conduite à tenir, traitements, prochaine visite.
- [ ] `ultrasounds` : grossesse/CPN, biométrie (BIP, LF, AC…), liquide amniotique, placenta, Doppler, col utérin, conclusion.
- [ ] `fetus` : individualisation en grossesse multiple (position, présentation, biométrie, Doppler par fœtus).
- [ ] `lab_exams` : prescription, type, date prélèvement, résultats.
- [ ] `pregnancy_risks` : risques/complications (enregistrement réservé professionnel habilité).
- [ ] `deliveries` (accouchements) : admission (date/heure, motif, provenance, professionnel responsable, état initial), travail (début, surveillance, évolution, interventions), accouchement (date/heure, mode, indication césarienne, intervenants, complications, compte rendu), **lié à une grossesse**.
- [ ] `newborns` : fiche individuelle liée mère + accouchement — sexe, date/heure naissance, poids, taille, périmètre crânien, Apgar 1/5 min, observations.
- [ ] `postpartum_stays` : suites de couches (surveillance maternelle/néonatale, allaitement, complications, traitements) + sortie (date, états, recommandations, CR).
- [ ] `hospitalizations` : admission → sortie (motif, service/lit optionnel, épisodes de soins).
- [ ] `home_care_visits` : type de prestation (consultation domicile, soins infirmiers, suivi grossesse/post-partum, pansement, injection, prélèvement, suivi nouveau-né), patient, **adresse d'intervention**, professionnel affecté, date/heure, statut (programmée → affectée → en cours → réalisée/annulée), constantes, soins effectués, compte rendu, lien facture.
- [ ] `invoices` + `invoice_items` : source (consultation, CPN, écho, examen, accouchement, hospitalisation, domicile, autre), montant total, **montant payé + solde recalculés**, échéance éventuelle, statut (payé | partiel | impayé).
- [ ] `payments` : facture, montant, moyen (espèces | Mobile Money | virement | autre), opérateur/référence, reçu auto-généré, utilisateur encaisseur — **plusieurs paiements par facture**.
- [ ] `expenses` : catégorie (médicaments/consommables, matériel, salaires, loyer, factures, transport, entretien, autre), montant, date, pièce justificative (document lié).
- [ ] `financial_corrections` : correction tracée d'opération validée (jamais de suppression silencieuse).
- [ ] `documents` : métadonnées (patient, consultation/épisode de grossesse optionnels, type : PDF/image/résultat bio/écho/ordonnance/CR), référence stockage privé, accès privé contrôlé.
- [ ] `appointment_types` + `appointments` **cabinet** : RDV pris par la secrétaire au comptoir (patient, professionnel, date, motif, statut) — réutiliser le moteur de créneaux existant sans réservation publique.
- [ ] `cabinet_settings` : paramètres du cabinet (tarifs par acte, identifiant préfixe, seuils d'alerte CPN).
- [~] `users` : étendre à **7 rôles** : ADMIN_MEDECIN (acces complet), SECRETAIRE, MEDECIN_COLLABORATEUR, SAGE_FEMME, INFIRMIER, ASH, COMPTABLE (+ permissions fines par module).
- [ ] `login_history` : journal des connexions consultable par l'admin (existe en audit — ajouter vue dédiée).

### Maquettes / écrans
- [ ] Wireframes validés par le médecin : tableau de bord par rôle, fiche patient, dossier médical à 7 rubriques, consultation, CPN, accouchement, domicile, caisse, rapports.

## Phase 3 — Socle ✅ (90 %)

- [x] Nuxt 4 initialisé, structure `app/`, TypeScript strict.
- [x] Neon connecté : postgres.js, SSL auto, pool borné, `prepare:false` ; migrations drizzle-kit.
- [x] Environnements : `.env.example`, dev (Docker local) / prod (Vercel).
- [x] Dockerfile + vercel.json (cron).
- [~] Nettoyer du socle ce qui appartient à l'ancien concept booking (si décision [D] de masquage) : pages publiques, notifications patient, `notification_preferences`.
- [ ] Chiffrage calendrier / jours-homme (après maquettes validées — §7 du cahier).

## Phase 4 — Sécurité ✅ (75 %)

- [x] Authentification sécurisée : bcrypt coût 12, sessions opaques révocables en base, CSRF double soumission, rate limiting persistant par IP hachée HMAC, verrouillage progressif, anti-énumération.
- [x] A2F TOTP pour comptes internes + codes de secours.
- [x] Journal d'audit horodaté (qui, quoi, quel patient, IP hachée) + écritures protégées.
- [x] Validation zod systématique + Drizzle paramétré (anti-injection) + CSP/HSTS/nosniff + TipTap sanitisé (liste blanche).
- [ ] **7 rôles** + matrice de permissions fines par module (moindre privilège, aucun accès par défaut).
- [ ] Garde des routes/écrans par permission (pas seulement par rôle).
- [ ] Historique des connexions visible (page admin).
- [ ] Réinitialisation sécurisée des mots de passe par l'admin (déjà par e-mail — ajouter admin-forcé tracé).

## Phase 5 — Patients et dossiers (module 2 + 3) — PROCHAIN GROS CHANTIER

### Gestion des patients
- [ ] Refonte `patients` sans comptes : migration (patients actuels → registre cabinet).
- [ ] Génération transactionnelle de l'identifiant `MG-2026-00001` (séquence par année, permanent).
- [ ] Formulaire de création complète (nom, prénoms, sexe, naissance, coordonnées, contact d'urgence).
- [ ] Recherche rapide par numéro médical / nom / prénom / téléphone (index + pagination).
- [ ] Contrôle de doublons à la création (avertissement + fusion guidée si confirmé).
- [ ] Archivage selon règles de conservation (statut + vue archivés).
- [ ] Créer/modifier/consulter la fiche (secrétaire + médecins).

### Dossier médical permanent (7 rubriques, §3.3)
- [ ] Écran unique « Dossier » avec navigation par rubrique + historique chronologique unifié (consultations, prescriptions, examens, hospitalisations, accouchements, prestations) — chaque événement daté, identifiable, consultable.
- [ ] Rubrique 1 Identité (fiche).
- [ ] Rubrique 2 Antécédents & allergies (CRUD + traitements habituels).
- [ ] Rubrique 3 Médecine générale (vue des consultations générales).
- [ ] Rubrique 4 Gynécologie (profil gynéco + événements).
- [ ] Rubrique 5 Obstétrique (grossesses + accouchements liés).
- [ ] Rubrique 6 Historique chronologique (timeline fusionnée).
- [ ] Rubrique 7 Documents médicaux.

### Documents médicaux
- [ ] Abstraction `server/utils/storage.ts` (D4) : driver `local` (dev : `.data/documents` hors git) + driver `s3` (prod : R2 recommandé — voir `DECISIONS.md`) ; contrôle MIME (PDF/JPEG/PNG), taille max, nom normalisé.
- [ ] Table `documents` : métadonnées uniquement (type : PDF/image/résultat bio/écho/ordonnance/CR, patient, consultation/épisode de grossesse optionnels, référence stockage, auteur, date) + droits d'accès par rôle.
- [ ] Upload API (secrétaire + médecins) et téléchargement via stream serveur vérifié ou URL signée courte.
- [ ] UI rubrique 7 du dossier : liste, ajout, consultation, téléchargement.

## Phase 6 — Activités médicales (modules 4 + 5 + 6)

### Consultations et prescriptions (module 4)
- [ ] Créer une consultation : sélection patient (recherche), professionnel, date, motif.
- [ ] Saisie structurée : interrogatoire + observations (TipTap), **constantes** (champs mesurés avec unités), examen clinique, diagnostic (CIM-10 optionnel), examens demandés.
- [ ] Prescriptions : lignes médicament/posologie/durée ; génération d'ordonnance PDF imprimable.
- [ ] Compte rendu : rédiger → **clôturer** (verrouillage + correction tracée).
- [ ] Fiche de consultation PDF + demande d'examens PDF.
- [ ] Rattachement automatique au dossier permanent (historique).

### Gynécologie (module 5)
- [ ] Profil gynécologique par patiente (cycles, contraception, troubles).
- [ ] Consultations gynécologiques (type dédié) + historique.
- [ ] Examens, échographies, diagnostics, traitements rattachés au dossier.

### Obstétrique (module 6)
- [ ] Épisodes de grossesse : création (DDR, datation de référence, mode de conception, type, nb fœtus) — plusieurs épisodes successifs par patiente.
- [ ] **Calcul automatique** âge gestationnel + DPA selon datation de référence validée.
- [ ] **Traçabilité** de toute modification de la datation de référence (audit dédié).
- [ ] CPN : formulaire complet (surveillance maternelle + fœtale), historique des visites, prochaine visite.
- [ ] Échographies (biométrie, LA, placenta, Doppler, col, conclusion) + suivi biométrique.
- [ ] **Courbes de croissance fœtale** (graphique biométrie vs AG).
- [ ] Grossesse multiple : fiches fœtus individualisées.
- [ ] Examens biologiques (prescription, dates, résultats).
- [ ] Risques/complications (réservé professionnel habilité).
- [ ] Alertes : rendez-vous CPN à venir, examens à réaliser.

## Phase 7 — Maternité (module 7)

- [ ] Admission (patiente, date/heure, motif, provenance, responsable, état initial).
- [ ] Travail (début, surveillance maternelle et fœtale, évolution, interventions).
- [ ] Accouchement (date/heure, mode, indication césarienne, intervenants, complications, compte rendu) — lié à l'épisode de grossesse.
- [ ] Nouveau-né : fiche individuelle liée (sexe, date/heure, poids, taille, PC, Apgar, observations) — plusieurs par accouchement.
- [ ] Suites de couches : surveillance, allaitement, complications, traitements, suivi.
- [ ] Sortie : date, état mère/nouveau-né, traitement, recommandations, compte rendu.
- [ ] Hospitalisations : admission → sortie, consultables dans le dossier.

## Phase 8 — Prestations à domicile (module 8)

- [ ] Référentiel des types de prestation (consultation domicile, soins infirmiers, suivi grossesse/post-partum, pansements, injections, prélèvements, suivi nouveau-né).
- [ ] Programmer : patient + adresse d'intervention + type + date/heure.
- [ ] Affecter un professionnel ; statuts : programmée → affectée → en cours → réalisée/annulée.
- [ ] Compte rendu : constantes, soins effectués, notes.
- [ ] Facturation de la prestation + rattachement au dossier patient.
- [ ] Vue planning du jour/semaine par professionnel.

## Phase 9 — Gestion : comptabilité et rapports (modules 9 + 10)

### Comptabilité (module 9)
- [ ] Factures : lignes par acte (consultation, CPN, écho, examen, accouchement, hospitalisation, domicile, autre), montant total, échéance éventuelle.
- [ ] **Paiements partiels** : plusieurs règlements par facture, solde recalculé après chaque versement, statut payé/partiel/impayé.
- [ ] Moyens de paiement : espèces, Mobile Money (opérateur + référence), virement, autre.
- [ ] **Reçu automatique** à chaque règlement (PDF imprimable, numérotation).
- [ ] Journal des recettes et dépenses + état des créances (filtres).
- [ ] Dépenses par catégorie avec pièce justificative.
- [ ] Corrections tracées d'opérations validées (jamais de suppression silencieuse) — procédure dédiée + audit.
- [ ] Devise **XOF** partout (formatage, montants entiers).
- [~] FedaPay déjà intégré hors périmètre : garder branché en option [D], la saisie manuelle reste le parcours V1.

### Rapports et statistiques (module 10)
- [ ] Indicateurs : patients, consultations par période/spécialité, grossesses suivies, accouchements, césariennes, hospitalisations, prestations domicile.
- [ ] Financiers : recettes, dépenses, soldes, créances.
- [ ] Activité par professionnel + interventions réalisées.
- [ ] Filtres jour / semaine / mois / trimestre / année / période personnalisée.
- [ ] Export **PDF et Excel** selon les droits d'accès (xlsx déjà dans l'écosystème Otaku ; PDF via impression navigateur ou lib).

## Phase 10 — Validation

- [ ] Données fictives complètes (patients, grossesses, accouchements, factures) — jamais de données réelles avant validation (§4.3).
- [ ] Tests vitest des règles métier : identifiant permanent, calcul AG/DPA, solde facture multi-paiements, doublons, statuts domicile, corrections tracées.
- [ ] Tests des **13 critères de recette** (§9 du cahier) — scénarios automatisés quand possible.
- [ ] Tests permissions : chaque profil voit/agit exactement selon sa matrice.
- [ ] Sauvegardes : dump quotidien chiffré + **test de restauration documenté**.
- [ ] Accessibilité + responsive (téléphone/tablette) vérifiés.
- [ ] Revue de sécurité avant mise en ligne.

## Phase 11 — Déploiement

- [ ] Vérifications APDP : localisation des données, garanties contractuelles Neon, sous-traitants, transferts internationaux (§6).
- [ ] Procédures de sauvegarde/restauration/incidents documentées et testées.
- [ ] Règles de conservation et d'archivage paramétrées.
- [ ] Formation des utilisateurs (7 profils) + guides remis.
- [ ] Mise en production après validation du client (recette §9).

---

## Hors périmètre V1 mais déjà prêt (évolutions §11 du cahier)

- [x] Réservation en ligne avec créneaux temps réel + anti-collision (utile si le client veut l'ouvrir aux patients plus tard).
- [x] Paiement électronique FedaPay (webhook idempotent + réconciliation) — « paiements électroniques automatisés ».
- [x] Téléconsultation Jitsi — « téléconsultation vidéo avancée ».
- [x] Notifications e-mail Brevo + cron.
- [x] Design system (fenêtres signature, spotlight/tilt, reveal, thème sombre/clair), TipTap sanitisé, drag & drop (vue-draggable-plus).
