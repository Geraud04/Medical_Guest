<script setup lang="ts">
/** Agenda du praticien — vues jour/semaine, actions statuts, notes de consultation. */
useHead({ title: 'Mon agenda' })
definePageMeta({ layout: 'espace' })

const toast = useToast()

const view = ref<'day' | 'week'>('week')
const fromDate = ref(dayKeyOf(new Date()))
const days = computed(() => (view.value === 'day' ? 1 : 7))

interface AgendaAppointment {
  id: number
  startsAt: string
  endsAt: string
  status: string
  mode: string
  reason: string | null
  patientId: number
  patientFirstName: string
  patientLastName: string
}

const { data, refresh, status } = await useFetch<{ weekdays: { day: string; appointments: AgendaAppointment[] }[] }>(
  () => `/api/doctor/agenda?from=${fromDate.value}&days=${days.value}`,
  { watch: [fromDate, view] },
)

function shift(offset: number) {
  const d = new Date(`${fromDate.value}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + offset)
  fromDate.value = d.toISOString().slice(0, 10)
}

// notes
const notesAppointment = ref<AgendaAppointment | null>(null)
const noteContent = ref('')
const noteSaving = ref(false)

function openNotes(appt: AgendaAppointment) {
  notesAppointment.value = appt
  noteContent.value = ''
  api<{ note: { content: string } | null }>(`/api/appointments/${appt.id}/notes`)
    .then((r) => { noteContent.value = r.note?.content ?? '' })
    .catch(() => { noteContent.value = '' })
}

async function saveNotes() {
  if (!notesAppointment.value) return
  noteSaving.value = true
  try {
    await api(`/api/appointments/${notesAppointment.value.id}/notes`, { method: 'POST', body: { content: noteContent.value } })
    toast.ok('Note enregistrée')
    notesAppointment.value = null
  } catch (e) {
    toast.danger('Enregistrement impossible', errorMessage(e))
  } finally {
    noteSaving.value = false
  }
}

async function setStatus(appt: AgendaAppointment, status: 'completed' | 'no_show') {
  try {
    await api(`/api/appointments/${appt.id}/status`, { method: 'POST', body: { status } })
    toast.ok(status === 'completed' ? 'Marqué comme effectué' : 'Absence enregistrée')
    await refresh()
  } catch (e) {
    toast.danger('Action impossible', errorMessage(e))
  }
}

function shiftDate(offsetDays: number, iso: string) {
  const d = new Date(iso)
  d.setDate(d.getDate() + offsetDays)
  return formatShortDate(d)
}
</script>

<template>
  <div>
    <UiPageHeader
      eyebrow="Praticien"
      title="Mon agenda"
      description="Vos rendez-vous par jour ou par semaine. Marquez les consultations effectuées et rédigez vos notes."
    >
      <template #actions>
        <div class="flex items-center gap-2">
          <UiButton variant="outline" size="sm" @click="shift(view === 'day' ? -1 : -7)">←</UiButton>
          <input v-model="fromDate" type="date" class="rounded-lg border border-ardoise-300 px-3 py-1.5 text-sm" aria-label="Aller à la date">
          <UiButton variant="outline" size="sm" @click="shift(view === 'day' ? 1 : 7)">→</UiButton>
          <UiButton variant="ghost" size="sm" @click="fromDate = dayKeyOf(new Date())">Aujourd'hui</UiButton>
          <div class="flex rounded-lg border border-ardoise-200 overflow-hidden" role="tablist" aria-label="Vue">
            <button type="button" role="tab" :aria-selected="view === 'day'" class="px-3 py-1.5 text-sm font-semibold" :class="view === 'day' ? 'bg-primaire-800 text-white' : 'bg-white'" @click="view = 'day'">Jour</button>
            <button type="button" role="tab" :aria-selected="view === 'week'" class="px-3 py-1.5 text-sm font-semibold" :class="view === 'week' ? 'bg-primaire-800 text-white' : 'bg-white'" @click="view = 'week'">Semaine</button>
          </div>
        </div>
      </template>
    </UiPageHeader>

    <p v-if="status === 'pending'" class="squelette h-32" role="status">Chargement…</p>

    <template v-else>
      <div class="grid gap-4" :class="view === 'day' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-7'">
        <section v-for="day in data?.weekdays ?? []" :key="day.day" class="surface p-4">
          <h2 class="mb-3 text-sm font-bold capitalize text-ardoise-800">{{ formatDate(new Date(`${day.day}T12:00:00Z`)) }}</h2>
          <p v-if="!day.appointments.length" class="text-sm text-ardoise-500">Aucun rendez-vous.</p>
          <div class="flex flex-col gap-2">
            <div v-for="appt in day.appointments" :key="appt.id" class="rounded-lg border border-ardoise-200 p-3">
              <div class="flex items-center justify-between gap-2">
                <p class="tnum font-bold text-ardoise-900">{{ formatTime(appt.startsAt) }}</p>
                <UiBadge :tone="STATUS_TONES[appt.status] ?? 'neutral'">{{ STATUS_LABELS[appt.status] ?? appt.status }}</UiBadge>
              </div>
              <p class="mt-1 text-sm font-semibold text-ardoise-800">{{ appt.patientFirstName }} {{ appt.patientLastName }}</p>
              <p v-if="appt.reason" class="text-xs text-ardoise-600">{{ appt.reason }}</p>
              <p v-if="appt.mode === 'video'" class="text-xs font-semibold text-primaire-700">Téléconsultation</p>
              <div class="mt-2 flex flex-wrap gap-1.5" v-if="appt.status === 'confirmed' && new Date(appt.startsAt) <= new Date()">
                <UiButton size="sm" variant="outline" @click="setStatus(appt, 'completed')">Effectué</UiButton>
                <UiButton size="sm" variant="danger" @click="setStatus(appt, 'no_show')">Absent</UiButton>
              </div>
              <UiButton size="sm" variant="ghost" class="mt-1" @click="openNotes(appt)">Notes</UiButton>
            </div>
          </div>
        </section>
        <p v-if="!data?.weekdays.length" class="text-sm text-ardoise-500">Aucun rendez-vous sur la période.</p>
      </div>
    </template>

    <UiModal :open="Boolean(notesAppointment)" title="Notes de consultation" @close="notesAppointment = null">
      <p v-if="notesAppointment" class="text-sm text-ardoise-600">
        {{ notesAppointment.patientFirstName }} {{ notesAppointment.patientLastName }} — {{ formatDateTime(notesAppointment.startsAt) }}
      </p>
      <UiTextarea v-model="noteContent" label="Notes (visibles uniquement par vous et le patient concerné)" rows="8" class="mt-3" maxlength="4000" />
      <template #footer>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" @click="notesAppointment = null">Fermer</UiButton>
          <UiButton :loading="noteSaving" @click="saveNotes">Enregistrer</UiButton>
        </div>
      </template>
    </UiModal>
  </div>
</template>
