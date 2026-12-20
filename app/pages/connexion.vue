<script setup lang="ts">
/** Connexion — champ A2F affiché si le compte l'exige. */
useHead({ title: 'Connexion' })

const route = useRoute()
const { user } = useAuth()
const toast = useToast()

const email = ref('')
const password = ref('')
const totpCode = ref('')
const needTotp = ref(false)
const loading = ref(false)
const error = ref('')
const emailVerifiedMessage = computed(() => (route.query.verifie === '1' ? 'Votre adresse a bien été vérifiée, vous pouvez vous connecter.' : route.query.verifie === '0' ? 'Lien de vérification invalide ou expiré.' : ''))

// déjà connecté → redirection
if (import.meta.client && user.value) {
  await navigateTo(redirectAfterLogin(user.value.role))
}

function redirectAfterLogin(role: string): string {
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  if (redirect && redirect.startsWith('/')) return redirect
  if (role === 'MEDECIN') return '/agenda'
  if (role === 'PERSONNEL' || role === 'ADMIN') return '/admin'
  return '/mes-rendez-vous'
}

async function submit() {
  loading.value = true
  error.value = ''
  try {
    const result = await $fetch<{ role: string }>('/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value, totpCode: totpCode.value || undefined },
    })
    await useAuth().load()
    toast.ok('Bienvenue !')
    await navigateTo(redirectAfterLogin(result.role))
  } catch (e) {
    const err = e as { data?: { statusMessage?: string; data?: { needTotp?: boolean } } }
    if (err.data?.data?.needTotp) {
      needTotp.value = true
      error.value = 'Entrez le code à 6 chiffres de votre application d’authentification.'
    } else {
      error.value = errorMessage(e, 'Identifiants incorrects.')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-16">
    <div class="mb-8 text-center">
      <p class="sur-titre">Espace personnel</p>
      <h1 class="mt-1 text-2xl font-bold text-ardoise-900">Connexion</h1>
    </div>

    <div v-if="emailVerifiedMessage" class="mb-4 rounded-lg border p-3 text-sm" :class="route.query.verifie === '1' ? 'border-accent-200 bg-accent-50 text-accent-700' : 'border-erreur/30 bg-red-50 text-red-700'" role="status">
      {{ emailVerifiedMessage }}
    </div>

    <UiCard>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <UiInput v-model="email" label="Adresse électronique" type="email" required autocomplete="email" />
        <UiInput v-model="password" label="Mot de passe" type="password" required autocomplete="current-password" />
        <UiInput v-if="needTotp" v-model="totpCode" label="Code d'authentification (A2F)" hint="Code à 6 chiffres, ou un code de secours." autocomplete="one-time-code" />
        <p v-if="error" class="text-sm font-semibold text-erreur" role="alert">{{ error }}</p>
        <UiButton type="submit" :loading="loading" size="lg">Se connecter</UiButton>
      </form>
    </UiCard>

    <div class="mt-4 flex justify-between text-sm">
      <NuxtLink to="/mot-de-passe-oublie" class="lien">Mot de passe oublié ?</NuxtLink>
      <NuxtLink to="/inscription" class="lien">Créer un compte</NuxtLink>
    </div>
  </div>
</template>
