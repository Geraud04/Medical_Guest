<script setup lang="ts">
/** Annuaire des praticiens — recherche, filtres, pagination. */
useHead({ title: 'Trouver un praticien', meta: [{ name: 'description', content: 'Recherchez un praticien par nom, spécialité ou lieu.' }] })

interface DoctorRow {
  id: number
  name: string
  firstName: string
  lastName: string
  specialty: string | null
  location: string | null
  city: string | null
  biography: string | null
  consultationFeeCents: number | null
  currency: string
}

const q = ref('')
const specialite = ref('')
const page = ref(1)

const query = computed(() => {
  const params = new URLSearchParams()
  if (q.value.trim()) params.set('q', q.value.trim())
  if (specialite.value) params.set('specialite', specialite.value)
  params.set('page', String(page.value))
  params.set('taille', '12')
  return params.toString()
})

const { data, status } = await useFetch<{ doctors: DoctorRow[]; total: number }>(() => `/api/doctors?${query.value}`, {
  watch: [query],
})

const { data: refs } = await useFetch<{ specialties: { id: number; name: string }[] }>('/api/specialties')

const specialtyOptions = computed(() => [
  { value: '', label: 'Toutes les spécialités' },
  ...(refs.value?.specialties.filter((s) => s.id != null).map((s) => ({ value: String(s.id), label: s.name })) ?? []),
])

const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / 12)))
const loading = computed(() => status.value === 'pending')

function search() {
  page.value = 1
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-10">
    <UiPageHeader
      eyebrow="Annuaire"
      title="Trouver un praticien"
      description="Recherchez par nom, spécialité ou lieu. Chaque fiche indique les horaires de consultation."
    />

    <form class="mb-8 flex flex-col gap-3 sm:flex-row" role="search" @submit.prevent="search">
      <div class="flex-1">
        <label for="recherche" class="sr-only">Rechercher</label>
        <input
          id="recherche"
          v-model="q"
          type="search"
          placeholder="Nom du praticien ou spécialité…"
          class="w-full rounded-lg border border-ardoise-300 bg-white px-4 py-2.5 focus:border-primaire-600 focus:outline-none focus:ring-2 focus:ring-primaire-600/20"
          @keydown.enter="search"
        >
      </div>
      <select v-model="specialite" class="rounded-lg border border-ardoise-300 bg-white px-3 py-2.5" aria-label="Filtrer par spécialité" @change="search">
        <option v-for="option in specialtyOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <UiButton type="submit">Rechercher</UiButton>
    </form>

    <p v-if="loading" class="text-sm text-ardoise-600" role="status">Recherche en cours…</p>

    <template v-else>
      <UiEmpty v-if="!data?.doctors.length" title="Aucun praticien trouvé" description="Essayez un autre nom ou une autre spécialité.">
        <UiButton variant="outline" @click="q = ''; specialite = ''; search()">Réinitialiser la recherche</UiButton>
      </UiEmpty>

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <UiCard v-for="doctor in data.doctors" :key="doctor.id" :interactive="false">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="truncate text-base font-bold text-ardoise-900">
                <NuxtLink :to="`/praticiens/${doctor.id}`" class="hover:text-primaire-700">Dr {{ doctor.firstName }} {{ doctor.lastName }}</NuxtLink>
              </h2>
              <p class="text-sm font-semibold text-accent-600">{{ doctor.specialty ?? 'Médecine générale' }}</p>
              <p class="mt-1 text-xs text-ardoise-500">{{ doctor.location ?? '' }}{{ doctor.city ? ` — ${doctor.city}` : '' }}</p>
            </div>
          </div>
          <p class="mt-3 line-clamp-2 text-sm text-ardoise-600">{{ doctor.biography || 'Consultations sur rendez-vous.' }}</p>
          <div class="mt-4 flex items-center justify-between">
            <span v-if="doctor.consultationFeeCents" class="text-sm font-bold tnum text-ardoise-800">
              {{ formatAmount(doctor.consultationFeeCents, doctor.currency) }}
            </span>
            <UiButton :to="`/praticiens/${doctor.id}`" size="sm">Voir et réserver</UiButton>
          </div>
        </UiCard>
      </div>

      <nav v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
        <UiButton variant="outline" size="sm" :disabled="page <= 1" @click="page--">Précédent</UiButton>
        <span class="tnum text-sm text-ardoise-600">Page {{ page }} / {{ totalPages }}</span>
        <UiButton variant="outline" size="sm" :disabled="page >= totalPages" @click="page++">Suivant</UiButton>
      </nav>
    </template>
  </div>
</template>
