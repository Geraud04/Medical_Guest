<script setup lang="ts">
/** Mes rendez-vous (patient et vue praticien) — à venir / passés, actions complètes. */
useHead({ title: 'Mes rendez-vous' })

definePageMeta({ layout: 'espace' })

const { user } = useAuth()
const toast = useToast()

type AppointmentRow = {
  id: number
  startsAt: string
  endsAt: string
  status: string
  mode: string
  videoRoom: string | null
  reason: string | null
  patientId: number
  patientFirstName: string
  patientLastName: string
  doctorId: number
  doctorFirstName: string
  doctorLastName: string
  specialty: string | null
}

const when = ref<'upcoming' | 'past'>('upcoming')
const page = ref(1)

const query = computed(() => `when=${when.value}&page=${page.value}&taille=20`)
const { data, refresh, status } = await useFetch<{ appointments: AppointmentRow[]; total: number }>(
  () => `/api/appointments?${query.value}`,
  { watch: [query] },
)

const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / 20)))

// modale d'action en cours
const active = ref<AppointmentRow | null>(null)
const action = ref<'cancel' | 'reschedule' | null>(null)
const cancelReason = ref('')
const newDay = ref('')
const newTime = ref('')
const busy = ref(false)

function openAction(row: AppointmentRow, kind: 'cancel' | 'reschedule') {
  active.value = row
  action.value = kind
  cancelReason.value = ''
  newDay.value = dayKeyOf(row.startsAt)
  newTime.value = formatTime(row.startsAt)
}

async function confirmCancel() {
  if (!active.value) return
  busy.value = true
  try {
    const result = await api<{ lateCancellation: boolean }>(`/api/appointments/${active.value.id}/cancel`, {
      method: 'POST',
      body: { reason: cancelReason.value || undefined },
    })
    toast.ok('Rendez-vous annulé', result.lateCancellation ? 'Annulation tardive signalée au secrétariat.' : undefined)
    closeModal()
    await refresh()
  } catch (e) {
    toast.danger('Annulation impossible', errorMessage(e))
  } finally {
    busy.value = false
  }
}

async function confirmReschedule() {
  if (!active.value || !newDay.value || !newTime.value) return
  busy.value = true
  try {
    await api(`/api/appointments/${active.value.id}/reschedule`, {
      method: 'POST',
      body: { day: newDay.value, time: newTime.value },
    })
    toast.ok('Rendez-vous reporté', 'Un e-mail de confirmation a été envoyé.')
    closeModal()
    await refresh()
  } catch (e) {
    toast.danger('Report impossible', errorMessage(e))
  } finally {
    busy.value = false
  }
}

async function pay(row: AppointmentRow) {
  busy.value = true
  try {
    const result = await api<{ checkoutUrl?: string; alreadyPending?: boolean }>('/api/payments/init', {
      method: 'POST',
      body: { appointmentId: row.id },
    })
    if (result.checkoutUrl) {
      await navigateTo(result.checkoutUrl, { external: true })
    } else {
      toast.info('Paiement déjà en cours', 'Vérifiez votre messagerie : le lien de paiement vous attend.')
    }
  } catch (e) {
    toast.danger('Paiement indisponible', errorMessage(e))
  } finally {
    busy.value = false
  }
}

async function joinVisio(row: AppointmentRow) {
  try {
    const result = await api<{ url: string }>(`/api/appointments/${row.id}/video`)
    await navigateTo(result.url, { external: true })
  } catch (e) {
    toast.danger('Salle indisponible', errorMessage(e))
  }
}

function closeModal() {
  active.value = null
  action.value = null
}

const canAct = (row: AppointmentRow) =>
  ['pending', 'confirmed'].includes(row.status) && new Date(row.startsAt) > new Date()
</script>

<template>
  <div>
    <UiPageHeader
      eyebrow="Suivi"
      title="Mes rendez-vous"
      :description="user?.role === 'PATIENT' ? 'Gérez vos rendez-vous : report, annulation, paiement et téléconsultation.' : 'Tous les rendez-vous enregistrés.'"
    />

    <div class="mb-4 flex gap-2" role="tablist" aria-label="Filtrer les rendez-vous">
      <button
        type="button"
        role="tab"
        :aria-selected="when === 'upcoming'"
        class="rounded-lg px-4 py-2 text-sm font-semibold"
        :class="when === 'upcoming' ? 'bg-primaire-800 text-white' : 'bg-white text-ardoise-700 border border-ardoise-200'"
        @click="when = 'upcoming'; page = 1"
      >
        À venir
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="when === 'past'"
        class="rounded-lg px-4 py-2 text-sm font-semibold"
        :class="when === 'past' ? 'bg-primaire-800 text-white' : 'bg-white text-ardoise-700 border border-ardoise-200'"
        @click="when = 'past'; page = 1"
      >
        Historique
      </button>
    </div>

    <p v-if="status === 'pending'" class="squelette h-24" role="status">Chargement…</p>

    <UiEmpty
      v-else-if="!data?.appointments.length"
      :title="when === 'upcoming' ? 'Aucun rendez-vous à venir' : 'Aucun rendez-vous passé'"
      :description="when === 'upcoming' ? 'Réservez un créneau depuis la fiche d’un praticien.' : undefined"
    >
      <UiButton v-if="when === 'upcoming'" to="/praticiens">Trouver un praticien</UiButton>
    </UiEmpty>

    <div v-else class="flex flex-col gap-3">
      <UiCard v-for="row in data.appointments" :key="row.id">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <UiBadge :tone="STATUS_TONES[row.status] ?? 'neutral'">{{ STATUS_LABELS[row.status] ?? row.status }}</UiBadge>
              <UiBadge v-if="row.mode === 'video'" tone="info">Téléconsultation</UiBadge>
              <span v-if="row.reason" class="text-sm text-ardoise-600">{{ row.reason }}</span>
            </div>
            <p class="mt-1.5 font-bold text-ardoise-900">
              <NuxtLink :to="`/praticiens/${row.doctorId}`" class="hover:text-primaire-700">
                Dr {{ row.doctorFirstName }} {{ row.doctorLastName }}
              </NuxtLink>
              <span v-if="row.specialty" class="ml-2 text-sm font-semibold text-accent-600">{{ row.specialty }}</span>
            </p>
            <p class="text-sm font-semibold capitalize text-ardoise-800">{{ formatDate(row.startsAt) }} à {{ formatTime(row.startsAt) }}</p>
            <p v-if="user?.role !== 'PATIENT'" class="text-sm text-ardoise-600">
              Patient : {{ row.patientFirstName }} {{ row.patientLastName }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <UiButton v-if="row.mode === 'video' && row.status === 'confirmed'" size="sm" variant="secondary" @click="joinVisio(row)">
              Rejoindre la visio
            </UiButton>
            <UiButton
              v-if="user?.role === 'PATIENT' && row.status === 'confirmed'"
              size="sm"
              variant="outline"
              :disabled="busy"
              @click="pay(row)"
            >
              Payer en ligne
            </UiButton>
            <template v-if="canAct(row)">
              <UiButton size="sm" variant="outline" @click="openAction(row, 'reschedule')">Reporter</UiButton>
              <UiButton size="sm" variant="danger" @click="openAction(row, 'cancel')">Annuler</UiButton>
            </template>
          </div>
        </div>
      </UiCard>

      <nav v-if="totalPages > 1" class="flex items-center justify-center gap-2" aria-label="Pagination">
        <UiButton variant="outline" size="sm" :disabled="page <= 1" @click="page--">Précédent</UiButton>
        <span class="tnum text-sm text-ardoise-600">Page {{ page }} / {{ totalPages }}</span>
        <UiButton variant="outline" size="sm" :disabled="page >= totalPages" @click="page++">Suivant</UiButton>
      </nav>
    </div>

    <!-- Modale annulation -->
    <UiModal :open="action === 'cancel'" title="Annuler ce rendez-vous ?" size="sm" @close="closeModal">
      <p class="text-sm text-ardoise-600">Le créneau sera immédiatement libéré pour les autres patients.</p>
      <UiTextarea v-model="cancelReason" label="Raison (optionnel)" rows="3" class="mt-3" />
      <template #footer>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" @click="closeModal">Retour</UiButton>
          <UiButton variant="danger" :loading="busy" @click="confirmCancel">Confirmer l'annulation</UiButton>
        </div>
      </template>
    </UiModal>

    <!-- Modale report -->
    <UiModal :open="action === 'reschedule'" title="Reporter ce rendez-vous" @close="closeModal">
      <p class="text-sm text-ardoise-600">Le rendez-vous sera déplacé. Un e-mail de confirmation sera envoyé.</p>
      <div class="mt-3 grid gap-4 sm:grid-cols-2">
        <UiInput v-model="newDay" label="Nouveau jour" type="date" />
        <UiInput v-model="newTime" label="Nouvelle heure" type="time" />
      </div>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" @click="closeModal">Retour</UiButton>
          <UiButton :loading="busy" @click="confirmReschedule">Confirmer le report</UiButton>
        </div>
      </template>
    </UiModal>
  </div>
</template>
