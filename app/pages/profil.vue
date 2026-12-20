<script setup lang="ts">
/** Profil patient : coordonnées, préférences de notification, RGPD (export + suppression). */
useHead({ title: 'Mon profil' })
definePageMeta({ layout: 'espace' })

const toast = useToast()
const { user, logout } = useAuth()

interface ProfileData {
  profile: {
    email: string
    firstName: string
    lastName: string
    phone: string | null
    birthDate: string | null
    gender: string | null
    address: string | null
    city: string | null
    postalCode: string | null
    trustedPersonName: string | null
    trustedPersonContact: string | null
    emailVerified: boolean
  }
  preferences: { remindersEnabled: boolean; cancellationsEnabled: boolean }
}

const { data, refresh } = await useFetch<ProfileData>('/api/patient/profile')

const form = reactive({
  phone: '',
  birthDate: '',
  gender: '',
  address: '',
  city: '',
  postalCode: '',
  trustedPersonName: '',
  trustedPersonContact: '',
})

watchEffect(() => {
  if (data.value) {
    Object.assign(form, {
      phone: data.value.profile.phone ?? '',
      birthDate: data.value.profile.birthDate ?? '',
      gender: data.value.profile.gender ?? '',
      address: data.value.profile.address ?? '',
      city: data.value.profile.city ?? '',
      postalCode: data.value.profile.postalCode ?? '',
      trustedPersonName: data.value.profile.trustedPersonName ?? '',
      trustedPersonContact: data.value.profile.trustedPersonContact ?? '',
    })
  }
})

const prefs = computed(() => data.value?.preferences ?? { remindersEnabled: true, cancellationsEnabled: true })
const saving = ref(false)

async function save() {
  saving.value = true
  try {
    await api('/api/patient/profile', {
      method: 'PATCH',
      body: {
        phone: form.phone || undefined,
        birthDate: form.birthDate || undefined,
        gender: form.gender || undefined,
        address: form.address || undefined,
        city: form.city || undefined,
        postalCode: form.postalCode || undefined,
        trustedPersonName: form.trustedPersonName || undefined,
        trustedPersonContact: form.trustedPersonContact || undefined,
      },
    })
    toast.ok('Profil mis à jour')
    await refresh()
  } catch (e) {
    toast.danger('Enregistrement impossible', errorMessage(e))
  } finally {
    saving.value = false
  }
}

async function savePrefs() {
  try {
    await api('/api/patient/preferences', { method: 'PATCH', body: prefs.value })
    toast.ok('Préférences mises à jour')
  } catch (e) {
    toast.danger('Impossible d’enregistrer', errorMessage(e))
  }
}

async function togglePrefs() {
  await savePrefs()
}

// RGPD
const confirmDelete = ref(false)

async function exportData() {
  try {
    const blob = await $fetch('/api/patient/export', { responseType: 'blob' })
    const url = URL.createObjectURL(blob as Blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `medical-guest-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.ok('Export téléchargé')
  } catch (e) {
    toast.danger('Export impossible', errorMessage(e))
  }
}

async function deleteAccount() {
  try {
    await api('/api/patient/profile', { method: 'DELETE' })
    await logout()
    toast.ok('Compte supprimé', 'Vos données ont été anonymisées.')
    await navigateTo('/')
  } catch (e) {
    toast.danger('Suppression impossible', errorMessage(e))
  }
}
</script>

<template>
  <div v-if="data">
    <UiPageHeader
      eyebrow="Mon compte"
      title="Mon profil"
      :description="`${data.profile.firstName} ${data.profile.lastName} — ${data.profile.email}${data.profile.emailVerified ? '' : ' (adresse non vérifiée)'}`"
    />

    <div class="grid gap-6 lg:grid-cols-2">
      <UiCard>
        <p class="sur-titre mb-4">Mes informations</p>
        <form class="flex flex-col gap-4" @submit.prevent="save">
          <div class="grid gap-4 sm:grid-cols-2">
            <UiInput v-model="form.phone" label="Téléphone" type="tel" />
            <UiInput v-model="form.birthDate" label="Date de naissance" type="date" />
          </div>
          <UiInput v-model="form.address" label="Adresse" />
          <div class="grid gap-4 sm:grid-cols-2">
            <UiInput v-model="form.city" label="Ville" />
            <UiInput v-model="form.postalCode" label="Code postal" />
          </div>
          <UiInput v-model="form.trustedPersonName" label="Personne de confiance (optionnel)" hint="Contact à prévenir en cas de besoin." />
          <UiInput v-model="form.trustedPersonContact" label="Contact de la personne de confiance" type="tel" />
          <UiButton type="submit" :loading="saving">Enregistrer</UiButton>
        </form>
      </UiCard>

      <div class="flex flex-col gap-6">
        <UiCard>
          <p class="sur-titre mb-4">Notifications par e-mail</p>
          <div class="flex flex-col gap-3 text-sm">
            <p class="text-ardoise-600">Les confirmations de rendez-vous sont toujours envoyées. Vous pouvez désactiver les autres :</p>
            <label class="flex items-center justify-between gap-3 rounded-lg border border-ardoise-200 px-3 py-2.5">
              <span class="font-semibold text-ardoise-800">Rappels avant rendez-vous</span>
              <input v-model="prefs.remindersEnabled" type="checkbox" class="h-5 w-5 accent-primaire-700" @change="togglePrefs">
            </label>
            <label class="flex items-center justify-between gap-3 rounded-lg border border-ardoise-200 px-3 py-2.5">
              <span class="font-semibold text-ardoise-800">Notifications d'annulation</span>
              <input v-model="prefs.cancellationsEnabled" type="checkbox" class="h-5 w-5 accent-primaire-700" @change="togglePrefs">
            </label>
          </div>
        </UiCard>

        <UiCard>
          <p class="sur-titre mb-4">Mes données (RGPD)</p>
          <p class="text-sm text-ardoise-600">Vous pouvez télécharger toutes les données vous concernant, ou demander la suppression définitive de votre compte.</p>
          <div class="mt-4 flex flex-wrap gap-2">
            <UiButton variant="outline" @click="exportData">Exporter mes données</UiButton>
            <UiButton variant="danger" @click="confirmDelete = true">Supprimer mon compte</UiButton>
          </div>
        </UiCard>
      </div>
    </div>

    <UiModal :open="confirmDelete" title="Supprimer définitivement votre compte ?" size="sm" @close="confirmDelete = false">
      <p class="text-sm text-ardoise-700">
        Vos données personnelles seront anonymisées. Les rendez-vous passés sont conservés de manière anonyme
        pour raisons légales. Cette action est <strong>irréversible</strong>.
      </p>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" @click="confirmDelete = false">Annuler</UiButton>
          <UiButton variant="danger" @click="deleteAccount">Confirmer la suppression</UiButton>
        </div>
      </template>
    </UiModal>
  </div>
</template>
