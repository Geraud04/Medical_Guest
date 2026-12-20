<script setup lang="ts">
/** Carte KPI (kit Plume) : sur-titre + grande valeur tabulaire + note. */
defineProps<{
  label: string
  value: string | number
  hint?: string
}>()
</script>

<template>
  <div class="surface p-4">
    <p class="sur-titre">{{ label }}</p>
    <p class="mt-1 text-2xl font-bold tnum text-ardoise-900">{{ value }}</p>
    <p v-if="hint" class="mt-0.5 text-xs text-ardoise-600">{{ hint }}</p>
  </div>
</template>
