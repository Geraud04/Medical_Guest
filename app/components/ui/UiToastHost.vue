<script setup lang="ts">
/** Hôte de toasts (Teleport, aria-live polite, bordure tonale) — kit Plume. */
const { toasts, dismiss } = useToast()

const toneBorders = {
  ok: 'border-l-accent-500',
  info: 'border-l-primaire-500',
  warn: 'border-l-attention',
  danger: 'border-l-erreur',
}
</script>

<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-xs flex-col gap-2" aria-live="polite">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          :class="[toneBorders[toast.tone], 'pointer-events-auto rounded-carte border border-ardoise-200 border-l-4 bg-panel p-3 shadow-pop']"
          role="status"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-sm font-bold text-ardoise-900">{{ toast.title }}</p>
              <p v-if="toast.body" class="mt-0.5 text-xs text-ardoise-600">{{ toast.body }}</p>
            </div>
            <button type="button" class="p-1 text-ardoise-400 hover:text-ardoise-700" aria-label="Fermer la notification" @click="dismiss(toast.id)">✕</button>
          </div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.2s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
