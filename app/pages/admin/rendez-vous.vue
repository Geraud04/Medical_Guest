<script setup lang="ts">
/** Rendez-vous (secrétariat) — recherche par patient, filtre praticien, actions. */
useHead({ title: 'Rendez-vous — Secrétariat' })
definePageMeta({ layout: 'espace' })

const toast = useToast()

const q = ref('')
const when = ref<'upcoming' | 'past' | 'all'>('upcoming')
const page = ref(1)

const query = computed(() => {
  const params = new URLSearchParams({ when: when.value, page: String(page.value), taille: '20' })
  if (q.value.trim()) params.set('q', q.value.trim())
  return params.toString()
})

interface Row {
  id: number
  startsAt: string
  status: string
  mode: string
  reason: string | null
  patientFirstName: string
  patientLastName: string
  doctorFirstName: string
  doctorLastName: string
  specialty: string | null
}

const { data, refresh, status: loading } = await useFetch<{ appointments: Row[]; total: number }>(
  () => `/api/appointments?${query.value}`,
  { watch: [query] },
)

const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / 20)))

const activeRow = ref<Row | null>(null)
const cancelReason = ref('')
const busy = ref(false)

async function cancel(row: Row) {
  activeRow.value = row
  cancelReason.value = ''
}

async function confirmCancel() {
  if (!activeRow.value) return
  busy.value = true
  try {
    await api(`/api/appointments/${activeRow.value.id}/cancel`, { method: 'POST', body: { reason: cancelReason.value || undefined } })
    toast.ok('Rendez-vous annulé', 'Le patient et le praticien ont été notifiés.')
    activeRow.value = null
    await refresh()
  } catch (e) {
    toast.danger('Annulation impossible', errorMessage(e))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <UiPageHeader
      eyebrow="Secrétariat"
      title="Rendez-vous"
      description="Recherchez un rendez-vous par nom de patient. Annulation possible pour tout RDV à venir."
    />

    <form class="mb-4 flex flex-col gap-3 sm:flex-row" @submit.prevent="page = 1">
      <div class="flex-1">
        <label for="q-patient" class="sr-only">Nom du patient</label>
        <input id="q-patient" v-model="q" type="search" placeholder="Nom du patient…" class="w-full rounded-lg border border-ardoise-300 bg-panel px-4 py-2.5">
      </div>
      <select v-model="when" class="rounded-lg border border-ardoise-300 bg-panel px-3 py-2.5" aria-label="Période" @change="page = 1">
        <option value="upcoming">À venir</option>
        <option value="past">Passés</option>
        <option value="all">Tous</option>
      </select>
      <UiButton type="submit">Rechercher</UiButton>
    </form>

    <p v-if="loading === 'pending'" class="squelette h-24" role="status">Chargement…</p>

    <UiEmpty v-else-if="!data?.appointments.length" title="Aucun rendez-vous trouvé" description="Ajustez la recherche ou la période." />

    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-[640px] text-sm">
        <thead>
          <tr class="border-b border-ardoise-200 text-left text-xs uppercase tracking-wide text-ardoise-500">
            <th class="py-2 pr-3">Patient</th>
            <th class="py-2 pr-3">Praticien</th>
            <th class="py-2 pr-3">Date</th>
            <th class="py-2 pr-3">Statut</th>
            <th class="py-2 pr-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-ardoise-100">
          <tr v-for="row in data.appointments" :key="row.id">
            <td class="py-3 pr-3 font-semibold text-ardoise-800">{{ row.patientFirstName }} {{ row.patientLastName }}</td>
            <td class="py-3 pr-3">Dr {{ row.doctorFirstName }} {{ row.doctorLastName }}</td>
            <td class="py-3 pr-3 capitalize">{{ formatDate(row.startsAt) }} à {{ formatTime(row.startsAt) }}</td>
            <td class="py-3 pr-3"><UiBadge :tone="STATUS_TONES[row.status] ?? 'neutral'">{{ STATUS_LABELS[row.status] ?? row.status }}</UiBadge></td>
            <td class="py-3 pr-3">
              <UiButton v-if="['pending', 'confirmed'].includes(row.status) && new Date(row.startsAt) > new Date()" size="sm" variant="danger" @click="cancel(row)">Annuler</UiButton>
            </td>
          </tr>
        </tbody>
      </table>

      <nav v-if="totalPages > 1" class="mt-4 flex items-center justify-center gap-2" aria-label="Pagination">
        <UiButton variant="outline" size="sm" :disabled="page <= 1" @click="page--">Précédent</UiButton>
        <span class="tnum text-sm text-ardoise-600">Page {{ page }} / {{ totalPages }}</span>
        <UiButton variant="outline" size="sm" :disabled="page >= totalPages" @click="page++">Suivant</UiButton>
      </nav>
    </div>

    <UiModal :open="Boolean(activeRow)" title="Annuler ce rendez-vous ?" size="sm" @close="activeRow = null">
      <p class="text-sm text-ardoise-600">Le patient et le praticien recevront un e-mail d'annulation.</p>
      <UiTextarea v-model="cancelReason" label="Raison (optionnel)" rows="3" class="mt-3" />
      <template #footer>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" @click="activeRow = null">Retour</UiButton>
          <UiButton variant="danger" :loading="busy" @click="confirmCancel">Confirmer</UiButton>
        </div>
      </template>
    </UiModal>
  </div>
</template>
