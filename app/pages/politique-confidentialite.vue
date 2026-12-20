<script setup lang="ts">
useHead({ title: 'Politique de confidentialité' })
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <UiPageHeader eyebrow="Vos données" title="Politique de confidentialité (RGPD)" />
    <div class="flex flex-col gap-4 text-sm leading-relaxed text-ardoise-700">
      <h2 class="text-base font-bold text-ardoise-900">Données collectées</h2>
      <p>Nous collectons uniquement les données nécessaires à la gestion de vos rendez-vous : identité (nom, prénom), coordonnées (adresse électronique, téléphone), date de naissance, motif de consultation et notes rédigées par votre praticien. Aucune donnée bancaire n'est stockée : les paiements en ligne sont traités par FedaPay.</p>

      <h2 class="text-base font-bold text-ardoise-900">Finalités</h2>
      <ul class="list-disc pl-5">
        <li>Organiser et confirmer vos rendez-vous ;</li>
        <li>Vous envoyer confirmations, rappels et informations d'annulation ;</li>
        <li>Permettre au cabinet de gérer son agenda et son secrétariat ;</li>
        <li>Assurer la traçabilité des accès aux données (journal d'audit).</li>
      </ul>

      <h2 class="text-base font-bold text-ardoise-900">Durées de conservation</h2>
      <p>Vos données sont conservées pendant la durée de la relation avec le cabinet, puis selon les obligations légales applicables aux actes de soins. Les journaux d'accès sont conservés un an. Les jetons techniques (connexions, liens) sont purgés automatiquement.</p>

      <h2 class="text-base font-bold text-ardoise-900">Vos droits</h2>
      <p>Vous disposez d'un droit d'accès, de rectification, d'export et de suppression de vos données, depuis votre profil ou en contactant le secrétariat. La suppression anonymise votre compte ; les rendez-vous passés sont conservés sous forme anonyme pour raisons légales.</p>

      <h2 class="text-base font-bold text-ardoise-900">Sous-traitants</h2>
      <p>Hébergement des données : Neon (PostgreSQL managé). Envoi des e-mails transactionnels : Brevo. Paiements : FedaPay. Ces prestataires sont liés par des engagements de confidentialité et de sécurité.</p>

      <h2 class="text-base font-bold text-ardoise-900">Sécurité</h2>
      <p>Sessions chiffrées et expirables, mots de passe hachés, authentification à deux facteurs pour les comptes internes, limitation des tentatives de connexion, en-têtes de sécurité stricts, journalisation des accès internes à vos données.</p>

      <h2 class="text-base font-bold text-ardoise-900">Contact</h2>
      <p>Pour exercer vos droits : contactez le secrétariat de l'établissement, responsable du traitement des données.</p>
    </div>
  </div>
</template>
