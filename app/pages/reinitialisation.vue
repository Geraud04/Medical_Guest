<script setup lang="ts">
/** Réinitialisation effective du mot de passe via le jeton reçu par e-mail. */
useHead({ title: 'Nouveau mot de passe' })

const route = useRoute()
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const password = ref('')
const confirm = ref('')
const error = ref('')
const done = ref(false)
const loading = ref(false)

async function submit() {
  if (password.value !== confirm.value) {
    error.value = 'Les mots de passe ne correspondent pas.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const result = await $fetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: { token: token.value, password: password.value },
    })
    if (!result.ok) {
      error.value = result.message
      return
    }
    done.value = true
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-16">
    <div class="mb-8 text-center">
      <p class="sur-titre">Sécurité du compte</p>
      <h1 class="mt-1 text-2xl font-bold text-ardoise-900">Choisir un nouveau mot de passe</h1>
    </div>

    <UiCard v-if="!done && token">
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <UiInput v-model="password" label="Nouveau mot de passe" type="password" required autocomplete="new-password" hint="12 caractères minimum." />
        <UiInput v-model="confirm" label="Confirmation" type="password" required autocomplete="new-password" />
        <p v-if="error" class="text-sm font-semibold text-erreur" role="alert">{{ error }}</p>
        <UiButton type="submit" :loading="loading">Mettre à jour</UiButton>
      </form>
    </UiCard>

    <UiCard v-else-if="done">
      <p class="text-sm text-ardoise-700">Votre mot de passe a été mis à jour. Toutes vos sessions actives ont été déconnectées.</p>
      <UiButton class="mt-4" to="/connexion">Se connecter</UiButton>
    </UiCard>

    <UiCard v-else>
      <p class="text-sm text-ardoise-700">Lien invalide ou expiré. <NuxtLink to="/mot-de-passe-oublie" class="lien">Refaites une demande</NuxtLink>.</p>
    </UiCard>
  </div>
</template>
