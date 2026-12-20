<script setup lang="ts">
/**
 * Modale accessible (kit Plume) : Teleport body, overlay, Escape, focus initial,
 * verrou du scroll d'arrière-plan, bottom-sheet sur mobile.
 */
const props = withDefaults(defineProps<{
  open: boolean
  title: string
  size?: 'sm' | 'md' | 'lg'
}>(), { size: 'md' })

const emit = defineEmits<{ close: [] }>()

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) emit('close')
}

watch(() => props.open, (open) => {
  if (import.meta.client) {
    document.body.style.overflow = open ? 'hidden' : ''
  }
})

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (import.meta.client) document.body.style.overflow = ''
})

const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }
</script>

<template>
  <Teleport to="body">
    <div v-if="props.open" class="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4" role="dialog" aria-modal="true" :aria-label="props.title">
      <div class="absolute inset-0 bg-ardoise-900/40 backdrop-blur-sm" @click="emit('close')" />
      <div
        :class="[sizes[props.size], 'relative w-full bg-white rounded-t-carte sm:rounded-carte shadow-pop apparition max-h-[85vh] overflow-y-auto']"
      >
        <div class="sticky top-0 flex items-center justify-between border-b border-ardoise-200 bg-white px-5 py-4">
          <h2 class="text-base font-bold text-ardoise-900">{{ props.title }}</h2>
          <button type="button" class="rounded-lg p-2 text-ardoise-500 hover:bg-ardoise-100" aria-label="Fermer" @click="emit('close')">✕</button>
        </div>
        <div class="px-5 py-4">
          <slot />
        </div>
        <div v-if="$slots.footer" class="sticky bottom-0 border-t border-ardoise-200 bg-white px-5 py-4">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>
