<script setup lang="ts">
useHead({ title: 'Mentions légales' })
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <UiPageHeader eyebrow="Informations légales" title="Mentions légales" />
    <div class="prose-sm flex flex-col gap-4 text-sm leading-relaxed text-ardoise-700">
      <h2 class="text-base font-bold text-ardoise-900">Éditeur de la plateforme</h2>
      <p>La plateforme Medical Guest est exploitée par l'établissement de santé qui en fait usage (le « Responsable du traitement »). Les coordonnées complètes de l'établissement sont affichées sur ses supports officiels.</p>

      <h2 class="text-base font-bold text-ardoise-900">Objet</h2>
      <p>Medical Guest permet aux patients de prendre, gérer, reporter ou annuler des rendez-vous médicaux en ligne, et aux praticiens de gérer leur agenda.</p>

      <h2 class="text-base font-bold text-ardoise-900">Urgences</h2>
      <p>La plateforme ne prend pas en charge les situations d'urgence. En cas d'urgence vitale, appelez immédiatement le <strong>112</strong> ou votre numéro d'urgence local.</p>

      <h2 class="text-base font-bold text-ardoise-900">Responsabilité</h2>
      <p>Les informations de disponibilités sont fournies par les praticiens. Un créneau confirmé constitue une réservation ferme ; en cas d'imprévu majeur du praticien, le cabinet contacte le patient pour replanifier.</p>

      <h2 class="text-base font-bold text-ardoise-900">Paiement</h2>
      <p>Les paiements en ligne, lorsqu'ils sont proposés, sont traités par FedaPay. La plateforme ne stocke aucune donnée bancaire.</p>

      <h2 class="text-base font-bold text-ardoise-900">Contact</h2>
      <p>Pour toute question relative à vos données ou à l'utilisation de la plateforme, contactez le secrétariat de l'établissement ou utilisez l'adresse indiquée dans la politique de confidentialité.</p>
    </div>
  </div>
</template>
