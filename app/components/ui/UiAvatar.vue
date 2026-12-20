<script setup lang="ts">
/** Avatar à initiales, teinte déterministe par nom (kit Plume adapté). */
import { initials } from '../../utils/format'

const props = withDefaults(defineProps<{
  firstName: string
  lastName: string
  size?: 'sm' | 'md' | 'lg'
}>(), { size: 'md' })

const palette = ['bg-primaire-100 text-primaire-800', 'bg-accent-100 text-accent-800', 'bg-violet-100 text-violet-800', 'bg-amber-100 text-amber-800']
const tone = computed(() => {
  const hash = (props.firstName + props.lastName).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return palette[hash % palette.length]
})

const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg' }
</script>

<template>
  <span :class="[tone, sizes[props.size], 'inline-flex shrink-0 items-center justify-center rounded-full font-bold']" aria-hidden="true">
    {{ initials(props.firstName, props.lastName) }}
  </span>
</template>
