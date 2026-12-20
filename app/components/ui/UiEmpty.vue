<script setup lang="ts">
/** État vide soigné (kit Plume) : icône + titre + texte + action optionnelle. */
defineProps<{
  title: string
  description?: string
}>()
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-14 text-center">
    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primaire-50 text-2xl" aria-hidden="true">🗓️</div>
    <h3 class="text-base font-bold text-ardoise-900">{{ title }}</h3>
    <p v-if="description" class="max-w-md text-sm text-ardoise-600">{{ description }}</p>
    <div class="mt-2"><slot /></div>
  </div>
</template>
