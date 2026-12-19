# Questions nécessitant une intervention humaine

## Cahier des charges

- Pouvez-vous joindre le cahier des charges complet au format PDF, Word, Markdown ou texte ?
- Quelles sont les fonctionnalités obligatoires pour la première mise en production ?
- Quelles fonctionnalités peuvent être repoussées à une seconde version ?
- Quels écrans, parcours ou maquettes existent déjà ?
- Existe-t-il une charte graphique à respecter ?
- Existe-t-il un nom de marque, un logo ou des couleurs officielles ?

## Périmètre fonctionnel

- L’application est-elle réservée à la prise de rendez-vous ou doit-elle aussi gérer le dossier médical ?
- Quels professionnels sont concernés : médecins, infirmiers, sages-femmes, dentistes, kinésithérapeutes, etc. ?
- Quels types de rendez-vous doivent exister ?
- Les consultations peuvent-elles être au cabinet, à domicile ou en téléconsultation ?
- Plusieurs lieux ou établissements doivent-ils être gérés ?
- Plusieurs médecins peuvent-ils partager une salle ou une même ressource ?
- La prise de rendez-vous est-elle ouverte au public ou réservée aux patients inscrits ?
- Le personnel administratif doit-il pouvoir prendre des rendez-vous au nom des patients ?
- Les créneaux doivent-ils être récurrents, bloqués, disponibles en liste d’attente ou réservables uniquement sur accord ?

## Règles de réservation

- Quel délai minimum faut-il respecter avant un rendez-vous ?
- Existe-t-il une durée d’annulation ou report gratuite ?
- Que se passe-t-il si un patient ne se présente pas ?
- Peut-on réserver plusieurs rendez-vous successifs ?
- Combien de rendez-vous peuvent être réservés simultanément par un patient ?
- Faut-il demander des documents ou informations médicales avant confirmation ?
- Les rendez-vous urgents doivent-ils avoir un processus spécifique ?
- Existe-t-il des motifs interdits à la prise de rendez-vous ?

## Utilisateurs et droits

- Quelle liste exacte de rôles doit exister ?
- Un utilisateur peut-il avoir plusieurs rôles ?
- Qui peut créer, modifier ou supprimer les comptes patients ?
- Qui peut modifier les dossiers médicaux ?
- Qui peut voir les informations personnelles d’un patient ?
- Qui peut consulter les agendas de tous les professionnels ?
- Faut-il prévoir une procédure de délégation ou d’imitation de compte ?
- Quelle durée de session est souhaitée ?
- L’authentification à deux facteurs doit-elle être obligatoire ?

## Identité visuelle

- Y a-t-il déjà une maquette Figma ou une bibliothèque de composants ?
- Quelles polices peuvent être utilisées ?
- Quel niveau de modernité visuelle est attendu ?
- Doit-on respecter un niveau d’accessibilité précis ?
- Quels navigateurs et appareils doivent être compatibles ?

## Notifications

- Quels événements doivent déclencher une notification ?
- Quels moyens doivent être utilisés : e-mail, SMS, notification dans l’application ?
- Quels rappels sont nécessaires : 24 heures, 48 heures, une semaine ?
- Qui est responsable du paiement des SMS ?
- Quel fournisseur e-mail ou SMS est autorisé ?
- Quel nom d’expéditeur et quelle adresse e-mail doivent être utilisés ?

## Paiement

- La réservation doit-elle être payée en ligne ?
- Quels moyens de paiement sont nécessaires ?
- Qui gère les tarifs : cabinet, professionnel ou administrateur ?
- Existe-t-il des remboursements, avoirs ou franchises ?
- Faut-il produire une facture ou un reçu ?
- Quelle société ou entité doit apparaître sur les factures ?

## Dossier médical

- Le projet doit-il héberger des données de santé réelles ?
- Quel contenu exact doit être enregistré dans le dossier ?
- Qui est habilité à consulter chaque catégorie d’information ?
- Quelle durée de conservation des données est imposée ?
- Faut-il prévoir l’export du dossier patient ?
- Faut-il prévoir la suppression automatisée des données anciennes ?
- Existe-t-il un logiciel ou dossier médical existant à intégrer ?
- Des messages ou ordonnances doivent-ils être disponibles ?

## Téléconsultation

- La téléconsultation fait-elle partie du projet ?
- Quel fournisseur de visioconférence est autorisé ?
- Faut-il un temps d’attente virtuel ?
- Qui peut rejoindre la salle de visioconférence ?
- Faut-il enregistrer la consultation ?
- Faut-il prévoir une messagerie ou un partage de documents ?

## Langues et contenu

- Quelle langue principale doit être utilisée ?
- Le site doit-il être multilingue ?
- Quelles langues sont prioritaires ?
- Qui fournit les traductions validées ?
- Où les contenus éditoriaux doivent-ils être administrables ?

## Conformité

- Le projet traite-t-il des données personnelles ou des données de santé ?
- Quelle personne est responsable du traitement des données ?
- Un DPO ou responsable RGPD existe-t-il ?
- Faut-il fournir une analyse d’impact RGPD ?
- Quelle politique d’hébergement des données est imposée ?
- Les données doivent-elles rester sur un territoire précis ?
- Quels certificats ou audits de sécurité sont requis ?
- Quels textes légaux doivent apparaître sur le site ?

## Hébergement et intégration

- Existe-t-il déjà un hébergeur imposé ?
- Existe-t-il déjà un nom de domaine ?
- Existe-t-il une base de données ou un logiciel à migrer ?
- Existe-t-il une API tierce à intégrer ?
- Quelle cible de déploiement est prévue : VPS, Node, Docker, serveurless ou autre ?
- Quel budget mensuel d’infrastructure est disponible ?
- Existe-t-il une politique de sauvegarde imposée ?

## Fournisseurs externes

- Quel fournisseur d’e-mails doit être utilisé ?
- Quel fournisseur SMS doit être utilisé ?
- Quel fournisseur de paiement doit être utilisé ?
- Quel fournisseur de visioconférence doit être utilisé ?
- Quel fournisseur de stockage doit recevoir les pièces jointes ?
- Quelle solution de suivi des erreurs est autorisée ?
- Quelle solution de statistiques respecte les exigences RGPD ?

## Comptes et accès à fournir

- Les comptes fournisseurs peuvent-ils être créés par le développeur ?
- Qui pourra payer les abonnements externes ?
- Qui possède les droits d’administration des domaines et hébergeurs ?
- Qui possède les droits sur les comptes tiers : Google, Microsoft, Stripe, Twilio, etc. ?
- Qui doit fournir les clés API de production ?
- À qui les rôles administrateur doivent-ils être attribués ?

## Planning et validation

- Quelle est la date cible de mise en production ?
- Quelle est la date de recette ?
- Qui doit valider les maquettes ?
- Qui doit valider les parcours fonctionnels ?
- Qui doit effectuer les tests métier ?
- Qui doit fournir les données de démonstration ?
- Existe-t-il une période de maintenance ou de gel avant la mise en ligne ?

## Livrables

- Quels types de documentation sont exigés ?
- Faut-il fournir des scripts de sauvegarde et restauration ?
- Une formation utilisateur est-elle nécessaire ?
- Une période de support ou maintenance doit-elle être prévue ?
- Quels critères permettent de considérer le projet comme terminé ?
