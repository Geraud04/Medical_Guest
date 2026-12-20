<script setup lang="ts">
/** Pied de page : mentions, urgences, RGPD. */
const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-ardoise-200 bg-white">
    <div class="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div>
        <p class="font-bold text-primaire-800">Medical Guest</p>
        <p class="mt-2 text-sm text-ardoise-600">Plateforme de prise de rendez-vous médicaux.</p>
      </div>
      <nav class="flex flex-col gap-2 text-sm" aria-label="Liens légaux">
        <NuxtLink to="/mentions-legales" class="text-ardoise-600 hover:text-ardoise-900">Mentions légales</NuxtLink>
        <NuxtLink to="/politique-confidentialite" class="text-ardoise-600 hover:text-ardoise-900">Politique de confidentialité</NuxtLink>
        <NuxtLink to="/praticiens" class="text-ardoise-600 hover:text-ardoise-900">Trouver un praticien</NuxtLink>
      </nav>
      <div class="text-sm text-ardoise-600">
        <p class="font-bold text-ardoise-800">Urgences ?</p>
        <p class="mt-2">En cas d'urgence vitale, appelez immédiatement le <span class="tnum font-bold text-erreur">112</span> ou le SAMU.</p>
      </div>
    </div>
    <div class="border-t border-ardoise-100 py-4 text-center text-xs text-ardoise-500">
      © {{ year }} Medical Guest — Tous droits réservés.
    </div>
  </footer>
</template>
