<script setup lang="ts">
/** Page d'erreur globale à la charte (404 / 403 / 500). */
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const titles: Record<number, string> = {
  403: 'Accès refusé',
  404: 'Page introuvable',
  500: 'Une erreur est survenue',
}
const title = computed(() => titles[props.error.statusCode] ?? 'Une erreur est survenue')
const description = computed(() => {
  if (props.error.statusCode === 403) return 'Vous n’avez pas les droits nécessaires pour accéder à cette page.'
  if (props.error.statusCode === 404) return 'La page demandée n’existe pas ou a été déplacée.'
  return props.error.statusMessage || 'Réessayez dans un instant. Si le problème persiste, contactez le support.'
})

// évite l'indexation des pages d'erreur
useHead({ meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ardoise-50">
    <header class="border-b border-ardoise-200 bg-white px-4 py-4">
      <NuxtLink to="/" class="flex items-center gap-2 font-bold text-primaire-800">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-primaire-800 text-white" aria-hidden="true">+</span>
        Medical Guest
      </NuxtLink>
    </header>
    <main class="flex flex-1 items-center justify-center p-6">
      <div class="max-w-md text-center">
        <p class="sur-titre">Erreur {{ error.statusCode }}</p>
        <h1 class="mt-2 text-3xl font-bold text-ardoise-900">{{ title }}</h1>
        <p class="mt-3 text-ardoise-600">{{ description }}</p>
        <div class="mt-6 flex justify-center gap-3">
          <button type="button" class="rounded-lg bg-primaire-800 px-5 py-2.5 font-semibold text-white hover:bg-primaire-900" @click="goHome">
            Retour à l’accueil
          </button>
          <NuxtLink to="/mes-rendez-vous" class="rounded-lg border border-ardoise-300 px-5 py-2.5 font-semibold text-ardoise-700 hover:bg-ardoise-100">
            Mes rendez-vous
          </NuxtLink>
        </div>
      </div>
    </main>
  </div>
</template>
