<script setup lang="ts">
/** En-tête de page standard (kit Plume) : sur-titre + titre + description + actions. */
defineProps<{
  eyebrow?: string
  title: string
  description?: string
}>()
</script>

<template>
  <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <p v-if="eyebrow" class="sur-titre mb-1">{{ eyebrow }}</p>
      <h1 class="text-2xl font-bold text-ardoise-900">{{ title }}</h1>
      <p v-if="description" class="mt-1 max-w-2xl text-sm text-ardoise-600">{{ description }}</p>
    </div>
    <div v-if="$slots.actions" class="flex items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
