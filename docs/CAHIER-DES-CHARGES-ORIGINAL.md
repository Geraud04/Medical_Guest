# Cahier des charges original — MedicalGest (DOCUMENT CLIENT, SOURCE DE VÉRITÉ)

> Copie texte du PDF « Cahier des charges fonctionnel et technique — MedicalGest V1,
> Décembre 2026 » fourni par le client. En cas de divergence avec tout autre document
> du dépôt, CE document prime.

---

## Fiche de synthèse

| Élément | Description |
|---|---|
| Nom du projet | MedicalGest |
| Client | Docteur KOTIN Wesmer |
| Structure cible | Un seul cabinet médical |
| Type de solution | Application web responsive accessible par navigateur |
| Utilisateurs | Médecin, secrétaire, médecin collaborateur, sage-femme, infirmier, ASH et comptable |
| Langue et devise | Français – Franc CFA (XOF) |
| Technologies principales | Nuxt.js avec JavaScript ; Neon avec PostgreSQL |

## 1. Présentation générale du projet

### 1.1 Contexte
Le cabinet du Docteur KOTIN Wesmer souhaite disposer d'une plateforme centralisée pour gérer ses
activités médicales, administratives et financières. MedicalGest devra faciliter l'enregistrement des patients,
la tenue des dossiers médicaux, le suivi des consultations, de la gynécologie et de l'obstétrique, ainsi que la
gestion des accouchements, hospitalisations et prestations à domicile.

### 1.2 Problématique
La dispersion des informations et les traitements manuels peuvent compliquer la recherche des dossiers, le
suivi longitudinal des patients, la coordination du personnel, la facturation et la production de statistiques.
La plateforme devra réduire ces difficultés tout en renforçant la confidentialité et la traçabilité.

### 1.3 Objectif général
Concevoir et développer une application web permettant la gestion intégrée des activités du cabinet, depuis
l'accueil et l'enregistrement du patient jusqu'au suivi médical, à la facturation et aux rapports.

### 1.4 Objectifs spécifiques
- Centraliser les informations administratives et médicales des patients.
- Conserver un dossier médical permanent et un historique chronologique.
- Gérer les consultations, prescriptions, examens et documents médicaux.
- Assurer le suivi gynécologique et obstétrical, y compris les grossesses successives.
- Gérer les accouchements, les nouveau-nés et les hospitalisations.
- Planifier et tracer les prestations de soins médicaux à domicile.
- Suivre les recettes, dépenses, paiements partiels et créances.
- Produire des rapports médicaux, opérationnels et financiers.
- Gérer les utilisateurs, rôles, permissions et journaux d'activité.

## 2. Périmètre et principes de fonctionnement

### 2.1 Périmètre de la V1
La première version concerne un cabinet médical unique au Bénin, avec un dossier patient centralisé et
onze modules fonctionnels. L'application sera accessible sur ordinateur, tablette et téléphone via un
navigateur.

### 2.2 Modules principaux

| N° | Module | Finalité |
|---|---|---|
| 1 | Tableau de bord | Vue synthétique de l'activité médicale et financière. |
| 2 | Gestion des patients | Création, recherche, identification et gestion des fiches. |
| 3 | Dossiers médicaux | Dossier permanent, antécédents, allergies et historique. |
| 4 | Consultations et prescriptions | Enregistrement des consultations, diagnostics et prescriptions. |
| 5 | Gynécologie | Suivi gynécologique, examens et traitements. |
| 6 | Obstétrique | Suivi des grossesses et consultations prénatales. |
| 7 | Accouchements et hospitalisations | Admission, travail, accouchement, nouveau-né et sortie. |
| 8 | Prestations à domicile | Planification, affectation et compte rendu des interventions. |
| 9 | Comptabilité | Recettes, dépenses, factures, règlements et créances. |
| 10 | Rapports et statistiques | Indicateurs médicaux, opérationnels et financiers. |
| 11 | Équipe et utilisateurs | Comptes, rôles, permissions et traçabilité. |

### 2.3 Principes transversaux
- Un patient possède un dossier permanent unique.
- Les consultations, examens, prescriptions et événements sont rattachés au dossier du patient.
- Chaque grossesse est un épisode obstétrical distinct, lié à la patiente.
- Les informations antérieures restent consultables et ne sont pas écrasées par les nouvelles données.
- Les accès dépendent du rôle et des permissions attribuées.
- Les opérations sensibles sont horodatées et associées à l'utilisateur qui les a effectuées.

## 3. Description fonctionnelle détaillée

### 3.1 Module 1 – Tableau de bord
Le tableau de bord présente les indicateurs utiles à l'activité quotidienne, avec affichage adapté au rôle de
l'utilisateur.
- Nombre total de patients et nouveaux patients.
- Consultations du jour et rendez-vous à venir.
- Grossesses suivies et hospitalisations en cours.
- Prestations à domicile programmées ou en cours.
- Recettes, dépenses, solde et créances.
- Activités récentes et alertes pertinentes.

### 3.2 Module 2 – Gestion des patients
- Créer, consulter et modifier une fiche patient.
- Rechercher par numéro médical, nom, prénom ou téléphone.
- Contrôler les risques de doublons avant création.
- Enregistrer le nom, les prénoms, le sexe, la date de naissance, les coordonnées et la personne à contacter en
  cas d'urgence.
- Générer un identifiant unique, par exemple MG-2026-00001.
- Permettre l'archivage selon les règles de conservation applicables.

> L'identifiant médical est permanent et ne doit pas dépendre de l'année de retour du patient.

### 3.3 Module 3 – Dossier médical
Le dossier médical permanent est organisé dans l'ordre suivant :

| Rubrique | Contenu attendu |
|---|---|
| 1. Identité | Informations administratives et coordonnées du patient. |
| 2. Antécédents et allergies | Antécédents médicaux, chirurgicaux, familiaux, gynécologiques et obstétricaux ; allergies et traitements habituels. |
| 3. Médecine générale | Motif, interrogatoire, symptômes, constantes, examen clinique, diagnostic, examens et traitement. |
| 4. Gynécologie | Cycles, contraception, antécédents, examens, échographies, diagnostics et traitements. |
| 5. Obstétrique | Grossesses, suivi prénatal, accouchements, suites de couches et complications. |
| 6. Historique chronologique | Consultations, prescriptions, examens, hospitalisations, accouchements et prestations. |
| 7. Documents médicaux | PDF, images, résultats biologiques, échographies, ordonnances et comptes rendus. |

Chaque événement de l'historique doit être daté, identifiable et consultable. Les documents doivent être
associés au patient et, si pertinent, à une consultation ou à un épisode de grossesse.

### 3.4 Module 4 – Consultations et prescriptions
- Créer une consultation et sélectionner le patient concerné.
- Enregistrer le professionnel, la date, le motif, l'interrogatoire et les observations.
- Renseigner les constantes et l'examen clinique.
- Enregistrer le diagnostic et les examens demandés.
- Saisir les prescriptions et traitements.
- Rédiger et clôturer le compte rendu.
- Produire une fiche de consultation, une ordonnance ou une demande d'examens.

### 3.5 Module 5 – Gynécologie
- Enregistrer les consultations gynécologiques et leur historique.
- Suivre les cycles menstruels et les troubles associés.
- Renseigner les informations contraceptives lorsque pertinentes.
- Enregistrer les examens, échographies, diagnostics et traitements.
- Rattacher les événements au dossier médical permanent.

### 3.6 Module 6 – Obstétrique et suivi des grossesses
Chaque grossesse constitue un épisode distinct. Le système doit permettre de suivre plusieurs grossesses
successives pour une même patiente.
- Identification : date de début du suivi, DDR, datation échographique de référence, DPA, mode de conception,
  type de grossesse et nombre de fœtus.
- Consultations prénatales : date, âge gestationnel, motif, symptômes et événements depuis la visite
  précédente.
- Surveillance maternelle : tension artérielle, poids, hauteur utérine, œdèmes, bandelette urinaire et examen
  clinique.
- Surveillance fœtale : bruits du cœur fœtal, présentation, mouvements actifs et surveillance adaptée.
- Échographies : biométrie, liquide amniotique, placenta, Doppler, col utérin et conclusion.
- Examens biologiques : prescriptions, dates et résultats.
- Risques et complications : enregistrement par un professionnel habilité.
- Traitements, conduite à tenir, recommandations et prochain rendez-vous.

**Fonctionnalités obstétricales avancées**
- Calcul de l'âge gestationnel et de la DPA selon la datation de référence validée.
- Historique des consultations prénatales.
- Courbes de croissance et suivi biométrique.
- Suivi Doppler.
- Gestion individualisée des fœtus en cas de grossesse multiple.
- Alertes de rendez-vous et d'examens à réaliser.
- Traçabilité de toute modification de la datation de référence.

### 3.7 Module 7 – Accouchements et hospitalisations
- Admission : patiente, date et heure, motif, provenance, professionnel responsable et état initial.
- Travail : début, surveillance maternelle et fœtale, évolution et interventions.
- Accouchement : date et heure, mode, indication éventuelle de césarienne, intervenants, complications et
  compte rendu.
- Nouveau-né : fiche individuelle liée à la mère et à l'épisode d'accouchement ; sexe, date et heure de
  naissance, poids, taille, périmètre crânien, Apgar et observations.
- Suites de couches : surveillance maternelle et néonatale, allaitement, complications, traitements et suivi.
- Sortie : date, état de la mère et du nouveau-né, traitement, recommandations et compte rendu.

### 3.8 Module 8 – Prestations de soins médicaux à domicile
- Prestations : consultations à domicile, soins infirmiers, suivi de grossesse et post-partum, pansements,
  injections, prélèvements et suivi des nouveau-nés.
- Programmer une intervention, identifier le patient et enregistrer l'adresse du lieu d'intervention.
- Affecter un professionnel, une date, une heure et un type de prestation.
- Suivre les statuts : programmée, affectée, en cours, réalisée ou annulée.
- Enregistrer les constantes, soins effectués et comptes rendus.
- Facturer la prestation et rattacher l'opération au dossier du patient.

### 3.9 Module 9 – Comptabilité
Le module comptable doit couvrir les recettes, les dépenses, les factures, les paiements et les créances du
cabinet.
- Recettes : consultations, suivi prénatal, échographies, examens, accouchements, hospitalisations,
  prestations à domicile et autres prestations.
- Dépenses : médicaments et consommables, matériel, salaires, loyer, factures, transport, entretien et autres
  charges.
- Moyens de paiement : espèces, Mobile Money, virement bancaire et autre moyen.
- Paiements totaux ou partiels avec historique des règlements.
- Factures, reçus, journal des recettes et dépenses et état des créances.

Pour chaque facture : montant total, montant payé, solde restant, date, échéances éventuelles et statut
payé, partiellement payé ou impayé. Le solde est recalculé après chaque versement. Chaque règlement
donne lieu à un reçu. Les opérations validées doivent être corrigées par une procédure tracée plutôt que
supprimées silencieusement.

### 3.10 Module 10 – Rapports et statistiques
- Statistiques de patients et de consultations par période et spécialité.
- Nombre de grossesses suivies, accouchements, césariennes et hospitalisations.
- Nombre de prestations à domicile.
- Recettes, dépenses, soldes et créances.
- Activité par professionnel et interventions réalisées.
- Filtres par jour, semaine, mois, trimestre, année ou période personnalisée.
- Export des rapports en PDF et Excel, selon les droits d'accès.

### 3.11 Module 11 – Gestion de l'équipe et des utilisateurs

| Profil | Accès principal |
|---|---|
| Administrateur / Médecin | Accès complet et paramétrage. |
| Secrétaire | Identité des patients, rendez-vous, caisse et facturation. |
| Médecin collaborateur | Dossiers médicaux et consultations autorisés. |
| Sage-femme | Suivi obstétrical et actes autorisés. |
| Infirmier | Interventions attribuées, constantes, soins et comptes rendus. |
| ASH | Interventions à domicile et tâches autorisées. |
| Personnel comptable | Comptabilité et rapports financiers autorisés. |

- Créer, modifier, activer ou désactiver un compte.
- Attribuer un rôle et des permissions adaptées.
- Permettre la réinitialisation sécurisée des mots de passe.
- Conserver l'historique des connexions et des actions sensibles.
- Appliquer le principe du moindre privilège : aucun accès général n'est accordé par défaut.

## 4. Exigences non fonctionnelles

### 4.1 Ergonomie et compatibilité
- Interface en français, claire et cohérente.
- Navigation adaptée à un usage médical quotidien.
- Affichage responsive sur ordinateur, tablette et smartphone.
- Formulaires structurés, recherche rapide et tableaux lisibles.

### 4.2 Performance et disponibilité
- Optimiser les requêtes et les chargements de pages.
- Utiliser la pagination pour les listes volumineuses.
- Prévoir une stratégie de sauvegarde et de restauration testée.
- Définir des objectifs de disponibilité et de reprise avant le déploiement.

### 4.3 Sécurité et confidentialité
- Authentification sécurisée et comptes individuels.
- Contrôle d'accès par rôle et permission, vérifié côté serveur.
- Mots de passe stockés sous forme de hachage sécurisé.
- Communications chiffrées en HTTPS.
- Protection contre les injections SQL et les vulnérabilités Web courantes.
- Sessions protégées, expiration et révocation des accès.
- Journalisation des consultations et modifications sensibles.
- Sauvegardes protégées et procédures de restauration.
- Contrôle des fichiers importés et accès privé aux documents.
- Politique de conservation, d'archivage et de suppression à définir.

> Les données médicales sont sensibles. Les prototypes et essais initiaux utiliseront exclusivement des données
> fictives. Aucune donnée réelle ne devra être introduite avant validation des mesures de sécurité, de
> l'hébergement et des obligations réglementaires.

## 5. Architecture technique proposée

### 5.1 Technologies retenues

| Couche | Technologie / rôle |
|---|---|
| Framework web | Nuxt.js avec JavaScript |
| Interface | Vue.js, Tailwind CSS et PrimeVue |
| Serveur applicatif | API serveur Nuxt (Nitro) : règles métier, validation et autorisations |
| Base de données | PostgreSQL hébergé sur Neon |
| Documents | Stockage privé et sécurisé séparé de la base de données |
| Versionnement | Git et dépôt de code source |

### 5.2 Architecture logique
Le navigateur communique avec l'application Nuxt. Les traitements métier sont exécutés côté serveur par
les routes API Nuxt/Nitro. Le serveur valide les données, applique les permissions et communique avec
PostgreSQL sur Neon. Les documents sont conservés dans un stockage privé distinct ; la base conserve leurs
métadonnées et références.

Navigateur → Interface Nuxt.js → API serveur Nitro → logique métier et sécurité → PostgreSQL (Neon). En
complément : API serveur → stockage privé des documents.

### 5.3 Principales entités de données
La modélisation détaillée sera réalisée lors de la conception de la base de données. Les entités initialement
identifiées comprennent :
- Utilisateurs, rôles, permissions et journaux d'audit.
- Patients, dossiers médicaux, antécédents et allergies.
- Consultations générales, gynécologiques et prénatales.
- Grossesses, échographies, examens biologiques et prescriptions.
- Hospitalisations, accouchements et nouveau-nés.
- Prestations à domicile et affectations.
- Documents médicaux, factures, paiements et dépenses.
- Rendez-vous et paramètres du cabinet.

### 5.4 Relations métier essentielles
- Un patient possède un dossier permanent et plusieurs consultations.
- Une patiente peut avoir plusieurs épisodes de grossesse.
- Une grossesse possède plusieurs consultations prénatales et peut être liée à un accouchement.
- Un accouchement peut concerner plusieurs nouveau-nés.
- Un patient peut posséder plusieurs documents médicaux.
- Une facture peut recevoir plusieurs paiements.
- Un utilisateur peut réaliser plusieurs opérations, enregistrées dans les journaux.

Le choix du fournisseur de stockage documentaire et de l'hébergement applicatif reste à valider après
analyse des exigences de sécurité, de localisation et de conformité.

## 6. Contraintes et conformité réglementaire
Le projet est destiné au Bénin et traitera des données de santé. La conception et le déploiement devront
donc prendre en compte le Code du numérique en République du Bénin, les exigences de l'Autorité de
protection des données personnelles (APDP), les règles applicables aux données sensibles et les obligations
de confidentialité médicale.

Avant toute mise en production, le cabinet devra faire vérifier les formalités applicables, les conditions
d'hébergement, les transferts éventuels de données hors du Bénin, les durées de conservation, les droits
des personnes et les procédures de gestion des incidents auprès des interlocuteurs compétents.

> L'utilisation de Neon ne vaut pas, à elle seule, conformité réglementaire. La localisation des données, les
> garanties contractuelles, les sous-traitants et les transferts internationaux devront être examinés avant d'y
> héberger des données réelles.

## 7. Méthodologie et phases de réalisation

| Phase | Travaux principaux |
|---|---|
| 1. Cadrage | Validation du cahier des charges et des parcours utilisateurs. |
| 2. Conception | Architecture, maquettes, modèle de données et règles métier. |
| 3. Socle | Initialisation Nuxt, connexion Neon, configuration et environnements. |
| 4. Sécurité | Authentification, rôles, permissions et audit. |
| 5. Patients et dossiers | Identifiants, fiches patients, dossier médical et documents. |
| 6. Activités médicales | Consultations, prescriptions, gynécologie et obstétrique. |
| 7. Maternité | Accouchements, nouveau-nés et hospitalisations. |
| 8. Domicile | Planification, affectation et suivi des prestations. |
| 9. Gestion | Comptabilité, créances, rapports et statistiques. |
| 10. Validation | Tests, corrections, sécurité, sauvegardes et recette. |
| 11. Déploiement | Mise en production après validation, documentation et formation. |

Le calendrier et la charge en jours-homme seront chiffrés après validation des maquettes, des règles métier
détaillées, des intégrations attendues et des contraintes d'hébergement.

## 8. Livrables attendus
- Cahier des charges validé.
- Maquettes des écrans et parcours utilisateurs.
- Architecture technique et modèle de données documentés.
- Code source de l'application et scripts de base de données.
- Application web fonctionnelle et modules validés.
- Système de génération des documents et rapports.
- Documentation technique et guide utilisateur.
- Procédures de sauvegarde, restauration et gestion des incidents.
- Version déployée après validation de sécurité et de conformité.

## 9. Critères de recette et d'acceptation
La recette fonctionnelle devra vérifier au minimum les scénarios suivants :
- Un utilisateur autorisé peut se connecter et ses permissions sont appliquées.
- Un patient peut être créé, retrouvé et identifié par un numéro unique.
- Le dossier médical peut être consulté et enrichi sans écraser l'historique.
- Les consultations et prescriptions sont enregistrées et rattachées au bon patient.
- Plusieurs grossesses peuvent être suivies indépendamment pour une même patiente.
- Les événements obstétricaux, accouchements, nouveau-nés et hospitalisations sont correctement liés.
- Les documents médicaux peuvent être ajoutés et consultés par les seuls utilisateurs autorisés.
- Les prestations à domicile peuvent être programmées, affectées et clôturées.
- Les factures acceptent plusieurs paiements et calculent correctement le solde.
- Les rapports sont filtrables et exportables selon les autorisations.
- Les actions sensibles sont tracées.
- Les sauvegardes et restaurations sont testées.

La validation finale sera réalisée par le client sur la base de scénarios de recette convenus. Les contenus
médicaux et les formulaires devront être validés par les professionnels de santé du cabinet.

## 10. Gestion des risques

| Risque | Mesure de maîtrise |
|---|---|
| Perte de données | Sauvegardes, surveillance et tests de restauration. |
| Accès non autorisé | Authentification forte selon le risque, permissions et audit. |
| Doublons patients | Recherche préalable et contrôles d'unicité. |
| Erreur de saisie | Validation des formulaires et contrôles de cohérence. |
| Perte ou fuite de documents | Stockage privé, contrôle d'accès et sauvegardes. |
| Erreur financière | Historique des règlements, rapprochement et corrections tracées. |
| Indisponibilité réseau | Procédure de continuité et consignes de fonctionnement dégradé. |
| Non-conformité | Revue réglementaire et validation préalable auprès des autorités compétentes. |

## 11. Évolutivité
La V1 est destinée à un seul cabinet, mais la conception devra rester modulaire afin de faciliter l'ajout de
nouvelles spécialités et fonctionnalités sans refonte générale.
- Ajout de spécialités médicales.
- Pédiatrie, cardiologie, dermatologie et autres domaines.
- Intégration avec des laboratoires ou systèmes externes.
- Paiements électroniques automatisés.
- Téléconsultation vidéo avancée.
- Application mobile native.
- Gestion multi-établissements, dans une version ultérieure.

## 12. Conditions préalables à la mise en production
- Validation du périmètre et des formulaires par le cabinet.
- Tests fonctionnels, techniques et de sécurité.
- Vérification de l'hébergement et des obligations auprès de l'APDP.
- Mise en place des sauvegardes et tests de restauration.
- Définition des règles de conservation et des accès.
- Formation des utilisateurs et remise de la documentation.
- Validation des procédures de gestion des incidents.

## 13. Conclusion
MedicalGest est un projet de digitalisation globale des activités du cabinet du Docteur KOTIN Wesmer. La
plateforme vise à centraliser les informations, améliorer le suivi des patients, fluidifier les activités
médicales et administratives et renforcer la traçabilité.

La réussite du projet reposera sur une architecture fiable et évolutive, une interface adaptée aux pratiques
du cabinet et une protection rigoureuse des données de santé.

Ce cahier des charges constitue la base de référence pour la conception, le développement, les tests et le
déploiement de MedicalGest.

---
Fin du document – MedicalGest V1 – Cahier des charges fonctionnel et technique
