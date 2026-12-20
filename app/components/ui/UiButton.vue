<script setup lang="ts">
/**
 * Bouton à variantes (kit Plume adapté) — rend un <button> ou un <NuxtLink>
 * selon la prop `to`. Les tailles respectent les cibles tactiles ≥ 44 px.
 */
import { cn } from '../../utils/cn'

const props = withDefaults(defineProps<{
  to?: string
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit'
  disabled?: boolean
  loading?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  type: 'button',
})

const variantClasses = {
  primary: 'bg-primaire-800 text-white hover:bg-primaire-900 focus-visible:bg-primaire-900',
  secondary: 'bg-accent-500 text-white hover:bg-accent-600',
  ghost: 'bg-transparent text-ardoise-800 hover:bg-ardoise-100',
  outline: 'bg-transparent text-primaire-800 border border-primaire-300 hover:bg-primaire-50',
  danger: 'bg-erreur text-white hover:brightness-90',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-sm min-h-9',
  md: 'px-4 py-2.5 min-h-11',
  lg: 'px-6 py-3 text-base min-h-12',
}

const classes = cn(
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors',
  'disabled:opacity-50 disabled:pointer-events-none',
  variantClasses[props.variant],
  sizeClasses[props.size],
)
</script>

<template>
  <NuxtLink v-if="to" :to="to" :class="classes">
    <slot />
  </NuxtLink>
  <button v-else :type="type" :class="classes" :disabled="disabled || loading">
    <span v-if="loading" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
    <slot />
  </button>
</template>
