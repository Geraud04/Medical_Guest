<script setup lang="ts">
/** Pastille de statut colorée — jamais l'information par la couleur seule (a11y). */
const props = withDefaults(defineProps<{
  tone?: 'ok' | 'info' | 'warn' | 'danger' | 'neutral'
}>(), { tone: 'neutral' })

const tones = {
  ok: 'bg-accent-50 text-accent-700 border-accent-200',
  info: 'bg-primaire-50 text-primaire-700 border-primaire-200',
  warn: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  neutral: 'bg-ardoise-100 text-ardoise-700 border-ardoise-200',
}
</script>

<template>
  <span :class="['inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', tones[props.tone]]">
    <slot />
  </span>
</template>
