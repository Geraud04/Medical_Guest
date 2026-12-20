<script setup lang="ts">
/** Demande de réinitialisation de mot de passe — réponse constante (anti-énumération). */
useHead({ title: 'Mot de passe oublié' })

const email = ref('')
const sent = ref(false)
const loading = ref(false)

async function submit() {
  loading.value = true
  try {
    await $fetch('/api/auth/forgot-password', { method: 'POST', body: { email: email.value } })
  } finally {
    loading.value = false
    sent.value = true // affiché quelle que soit la réponse (aucune fuite d'existence)
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-16">
    <div class="mb-8 text-center">
      <p class="sur-titre">Aide au compte</p>
      <h1 class="mt-1 text-2xl font-bold text-ardoise-900">Mot de passe oublié</h1>
    </div>

    <UiCard v-if="!sent">
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <UiInput v-model="email" label="Votre adresse électronique" type="email" required />
        <UiButton type="submit" :loading="loading">Recevoir le lien de réinitialisation</UiButton>
      </form>
    </UiCard>

    <UiCard v-else>
      <p class="text-sm text-ardoise-700">
        Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient d'être envoyé.
        Le lien est valable une heure.
      </p>
      <UiButton class="mt-4" variant="outline" to="/connexion">Retour à la connexion</UiButton>
    </UiCard>
  </div>
</template>
