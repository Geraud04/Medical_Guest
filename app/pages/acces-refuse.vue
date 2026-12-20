<script setup lang="ts">
useHead({ title: 'Accès refusé' })
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-24 text-center">
    <p class="sur-titre">Erreur 403</p>
    <h1 class="mt-2 text-3xl font-bold text-ardoise-900">Accès refusé</h1>
    <p class="mt-3 text-ardoise-600">Votre compte ne dispose pas des droits nécessaires pour cette page. Si vous pensez qu'il s'agit d'une erreur, contactez le secrétariat.</p>
    <div class="mt-6 flex justify-center gap-3">
      <UiButton to="/">Accueil</UiButton>
      <UiButton to="/mes-rendez-vous" variant="outline">Mes rendez-vous</UiButton>
    </div>
  </div>
</template>
