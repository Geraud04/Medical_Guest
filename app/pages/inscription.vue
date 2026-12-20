<script setup lang="ts">
/** Inscription patient — consentement RGPD obligatoire (horodaté côté serveur). */
useHead({ title: 'Créer un compte' })

const toast = useToast()
const { load } = useAuth()
const route = useRoute()

const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  rgpdConsent: false,
})
const error = ref('')
const loading = ref(false)

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/register', {
      method: 'POST',
      body: {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
        rgpdConsent: form.rgpdConsent,
      },
    })
    await load()
    toast.ok('Compte créé', 'Vérifiez votre boîte mail pour confirmer votre adresse.')
    await navigateTo(typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/mes-rendez-vous')
  } catch (e) {
    error.value = errorMessage(e, 'Impossible de créer le compte. Vérifiez les informations.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-16">
    <div class="mb-8 text-center">
      <p class="sur-titre">Nouveau patient</p>
      <h1 class="mt-1 text-2xl font-bold text-ardoise-900">Créer votre compte</h1>
      <p class="mt-2 text-sm text-ardoise-600">Prenez vos rendez-vous en autonomie, retrouvez votre historique et vos confirmations.</p>
    </div>

    <UiCard>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="form.firstName" label="Prénom" required autocomplete="given-name" />
          <UiInput v-model="form.lastName" label="Nom" required autocomplete="family-name" />
        </div>
        <UiInput v-model="form.email" label="Adresse électronique" type="email" required autocomplete="email" />
        <UiInput v-model="form.phone" label="Téléphone (optionnel)" type="tel" autocomplete="tel" hint="Utilisé uniquement par le cabinet si nécessaire." />
        <UiInput
          v-model="form.password"
          label="Mot de passe"
          type="password"
          required
          autocomplete="new-password"
          hint="12 caractères minimum."
        />
        <label class="flex items-start gap-2 text-sm text-ardoise-700">
          <input v-model="form.rgpdConsent" type="checkbox" required class="mt-0.5 accent-primaire-700">
          <span>
            J'accepte que mes informations soient utilisées pour la gestion de mes rendez-vous, conformément à la
            <NuxtLink to="/politique-confidentialite" class="lien">politique de confidentialité</NuxtLink>. *
          </span>
        </label>
        <p v-if="error" class="text-sm font-semibold text-erreur" role="alert">{{ error }}</p>
        <UiButton type="submit" :loading="loading" size="lg">Créer mon compte</UiButton>
      </form>
    </UiCard>

    <p class="mt-4 text-center text-sm">
      Déjà inscrit ? <NuxtLink to="/connexion" class="lien">Se connecter</NuxtLink>
    </p>
  </div>
</template>
