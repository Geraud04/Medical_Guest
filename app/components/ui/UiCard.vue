<script setup lang="ts">
/** Carte de surface (kit Plume adapté au thème clair). */
const props = withDefaults(defineProps<{
  interactive?: boolean
  padded?: boolean
}>(), { padded: true })
</script>

<template>
  <div
    :class="[
      'bg-panel border border-ardoise-200 rounded-carte shadow-carte',
      props.padded && 'p-5',
      props.interactive && 'transition-all hover:-translate-y-0.5 hover:shadow-carte-hover cursor-pointer',
    ]"
  >
    <slot />
  </div>
</template>
