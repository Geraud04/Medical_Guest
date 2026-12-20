# Todo liste détaillée — application médicale

> **État d'avancement (2026-12-20)** : la V1 est implémentée — voir le
> [cahier des charges](CAHIER-DES-CHARGES.md) pour les décisions validées
> (PostgreSQL Neon, paiement FedaPay, e-mails Brevo, téléconsultation Jitsi,
> déploiement Vercel).
> Réalisé : préparation, charte et composants (kit UI accessible), architecture
> Nuxt 4 + middleware de rôles, comptes/authentification (vérification e-mail,
> réinitialisation, A2F TOTP, sessions révocables), gestion patients, prise de
> rendez-vous anti-collision transactionnelle (délai 2 h, quota, annulation
> 24 h), agenda médecins (horaires/indispos/congés, vues jour-semaine),
> notifications Brevo (confirmations, rappels J-1 par cron, journalisation),
> administration (tableau de bord, utilisateurs, référentiels, journaux
> d'audit), paiement FedaPay (webhook unique idempotent, réconciliation),
> téléconsultation Jitsi (salle par RDV, contrôle d'accès), conformité RGPD
> (consentement, export, anonymisation, purge automatique), sécurité (rate
> limiting persistant, CSP/HSTS, anti-énumération), tests unitaires des règles
> métier, données de démonstration, documentation et configuration de
> déploiement (vercel.json + Dockerfile).
> Reste avant mise en production réelle : recette utilisateur, comptes
> fournisseurs définitifs (clés Brevo/FedaPay réelles) et revue de sécurité
> finale.

## 0. Préparation du projet

- [ ] Recevoir et analyser le cahier des charges final.
- [ ] Valider les parcours utilisateur et les rôles.
- [ ] Définir le périmètre de la première version.
- [ ] Répertorier les écrans, règles métier et contraintes réglementaires.
- [ ] Choisir l’infrastructure, la base de données et les fournisseurs externes.
- [ ] Valider le modèle de données initial.
- [ ] Établir les environnements de développement, test et production.
- [ ] Configurer les variables d’environnement.
- [ ] Définir la stratégie de sauvegarde, sécurité et journalisation.

## 1. Design et expérience utilisateur

- [ ] Construire la charte graphique médicale.
- [ ] Concevoir les composants réutilisables.
- [ ] Réaliser les maquettes desktop et mobile.
- [ ] Créer l’arborescence des pages.
- [ ] Concevoir les états chargement, vide, erreur et succès.
- [ ] Garantir l’accès clavier et les contrastes WCAG.
- [ ] Ajouter les textes d’aide, validations et consentements.
- [ ] Valider les parcours sur mobile et desktop.

## 2. Architecture Nuxt

- [ ] Mettre en place les dossiers Nuxt recommandés.
- [ ] Configurer les layouts publics et authentifiés.
- [ ] Ajouter le middleware d’accès selon les rôles.
- [ ] Configurer les routes publiques et privées.
- [ ] Structurer les composants de page et composants génériques.
- [ ] Ajouter les composables métiers.
- [ ] Centraliser les appels API.
- [ ] Configurer les métadonnées SEO et Open Graph.
- [ ] Mettre en place la gestion globale des erreurs.
- [ ] Ajouter les pages 404, 403 et maintenance.

## 3. Comptes et authentification

- [ ] Créer l’inscription patient.
- [ ] Créer la connexion et la déconnexion.
- [ ] Implémenter la vérification d’adresse électronique.
- [ ] Implémenter la réinitialisation du mot de passe.
- [ ] Ajouter l’authentification à facteurs multiples si exigée.
- [ ] Gérer les sessions et l’expiration.
- [ ] Ajouter les autorisations par rôle.
- [ ] Protéger les données sensibles côté serveur.
- [ ] Ajouter les comptes internes médecin, personnel et administrateur.
- [ ] Permettre la désactivation d’un compte.
- [ ] Préparer la gestion des consentements et traces de connexion.

## 4. Gestion des patients

- [ ] Créer la fiche patient.
- [ ] Gérer les informations personnelles.
- [ ] Gérer les coordonnées de contact.
- [ ] Gérer les personnes de confiance ou aidants si nécessaire.
- [ ] Ajouter les documents administratifs.
- [ ] Ajouter l’historique des rendez-vous.
- [ ] Préparer l’historique médical selon les exigences.
- [ ] Permettre la modification par autorisations appropriées.
- [ ] Assurer les recherches paginées et filtrées.
- [ ] Masquer les données selon les droits d’accès.

## 5. Prise de rendez-vous

- [ ] Afficher les professionnels disponibles.
- [ ] Afficher les spécialités et lieux.
- [ ] Afficher les créneaux disponibles.
- [ ] Sélectionner le motif de consultation.
- [ ] Vérifier les informations requises avant réservation.
- [ ] Empêcher les doubles réservations.
- [ ] Prévenir les chevauchements côté serveur.
- [ ] Permettre l’annulation avec règle de délai.
- [ ] Permettre le report d’un rendez-vous.
- [ ] Gérer les listes d’attente.
- [ ] Gérer les rendez-vous récurrents si nécessaire.
- [ ] Afficher les rendez-vous annulés, terminés et absents.
- [ ] Envoyer les confirmations et rappels.
- [ ] Permettre la prise en charge des rendez-vous par le personnel.

## 6. Agenda des médecins

- [ ] Créer les horaires de travail.
- [ ] Gérer les indisponibilités.
- [ ] Ajouter les congés et exceptions.
- [ ] Gérer les durées selon le type de consultation.
- [ ] Afficher l’agenda jour, semaine et mois.
- [ ] Permettre le déplacement ou l’annulation.
- [ ] Afficher les informations nécessaires au professionnel.
- [ ] Identifier les ressources et salles si applicable.
- [ ] Synchroniser éventuellement avec un calendrier externe.

## 7. Notifications

- [ ] Configurer les modèles d’e-mails.
- [ ] Envoyer les confirmations de rendez-vous.
- [ ] Envoyer les rappels avant rendez-vous.
- [ ] Envoyer les notifications d’annulation ou report.
- [ ] Ajouter les SMS si prévus.
- [ ] Prévoir les notifications push si prévues.
- [ ] Permettre au patient de gérer ses préférences.
- [ ] Implémenter les relances et limites d’envoi.
- [ ] Journaliser les notifications envoyées.

## 8. Administration

- [ ] Créer le tableau de bord administrateur.
- [ ] Gérer les utilisateurs et rôles.
- [ ] Gérer les médecins et leurs activités.
- [ ] Gérer les lieux et salles.
- [ ] Gérer les spécialités et motifs.
- [ ] Gérer les paramètres de réservation.
- [ ] Consulter les statistiques d’activité.
- [ ] Exporter les données autorisées.
- [ ] Consulter les journaux d’audit.
- [ ] Gérer les contenus informatifs si prévu.

## 9. Paiements et facturation

- [ ] Déterminer si les paiements sont nécessaires.
- [ ] Mettre en place les modes de paiement validés.
- [ ] Créer les sessions de paiement sécurisées.
- [ ] Gérer les remboursements.
- [ ] Recevoir les confirmations de paiement via webhook.
- [ ] Assurer l’idempotence des transactions.
- [ ] Générer les reçus ou factures si requis.
- [ ] Afficher l’historique des paiements.

## 10. Téléconsultation

- [ ] Déterminer si cette fonctionnalité est dans le périmètre.
- [ ] Générer les liens de consultation sécurisés.
- [ ] Contrôler les droits d’accès à la salle.
- [ ] Gérer les rendez-vous avec mode présentiel ou visio.
- [ ] Prévoir la messagerie avant/après consultation si exigée.
- [ ] Gérer les échecs de connexion.
- [ ] Définir la durée de conservation des échanges.

## 11. Conformité et sécurité

- [ ] Réaliser l’analyse des données personnelles collectées.
- [ ] Valider la conformité RGPD avec le responsable du projet.
- [ ] Ajouter les mentions légales et politique de confidentialité.
- [ ] Ajouter le recueil du consentement.
- [ ] Protéger les données contre les accès non autorisés.
- [ ] Configurer les en-têtes HTTP de sécurité.
- [ ] Ajouter les protections contre les abus et bots.
- [ ] Limiter les tentatives de connexion.
- [ ] Chiffrer les données sensibles selon les contraintes.
- [ ] Préparer l’export et la suppression des données.
- [ ] Définir les durées de conservation.
- [ ] Activer les journaux d’accès essentiels.
- [ ] Réaliser une revue de sécurité avant mise en ligne.

## 12. Qualité et tests

- [ ] Configurer les outils de vérification du code.
- [ ] Ajouter les tests unitaires des règles métier.
- [ ] Ajouter les tests des composants.
- [ ] Ajouter les tests des parcours critiques.
- [ ] Tester les permissions de chaque rôle.
- [ ] Tester les cas d’annulation, report et absence.
- [ ] Tester les notifications et échecs externes.
- [ ] Vérifier les performances sur mobile.
- [ ] Vérifier l’accessibilité automatisée.
- [ ] Exécuter les tests sur les navigateurs ciblés.
- [ ] Préparer les données de démonstration.
- [ ] Corriger les anomalies bloquantes.

## 13. Déploiement

- [ ] Choisir l’hébergement adapté aux données médicales.
- [ ] Configurer le domaine et les certificats HTTPS.
- [ ] Configurer les variables d’environnement de production.
- [ ] Mettre en place les sauvegardes.
- [ ] Configurer les surveillances et alertes.
- [ ] Configurer les journaux centralisés.
- [ ] Préparer les scripts de migration.
- [ ] Tester une restauration de sauvegarde.
- [ ] Ajouter le suivi d’erreurs.
- [ ] Déployer en environnement de recette.
- [ ] Faire la recette utilisateur.
- [ ] Déployer en production.
- [ ] Préparer le plan de retour arrière.

## 14. Documentation et livraison

- [ ] Finaliser le README français.
- [ ] Documenter les variables d’environnement.
- [ ] Documenter les APIs internes.
- [ ] Documenter les rôles et permissions.
- [ ] Fournir les procédures d’exploitation.
- [ ] Fournir les procédures de sauvegarde et restauration.
- [ ] Fournir les scripts de déploiement.
- [ ] Préparer les guides utilisateur.
- [ ] Préparer la formation des administrateurs.
- [ ] Établir le support et la maintenance.
