<script setup lang="ts">
/**
 * Agenda du praticien — vues jour/semaine, actions statuts, notes TipTap,
 * et glisser-déposer d'un RDV vers un autre jour (= report assisté).
 */
import { Clock, Move, Stethoscope } from 'lucide-vue-next'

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

// --- notes de consultation (TipTap, client-only avec repli)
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

// --- statuts
async function setStatus(appt: AgendaAppointment, status: 'completed' | 'no_show') {
  try {
    await api(`/api/appointments/${appt.id}/status`, { method: 'POST', body: { status } })
    toast.ok(status === 'completed' ? 'Marqué comme effectué' : 'Absence enregistrée')
    await refresh()
  } catch (e) {
    toast.danger('Action impossible', errorMessage(e))
  }
}

// --- glisser-déposer : déplacer un RDV vers un autre jour (report assisté)
const dragOverDay = ref<string | null>(null)
const dragAppointment = ref<AgendaAppointment | null>(null)

function onDragStart(event: DragEvent, appt: AgendaAppointment) {
  dragAppointment.value = appt
  event.dataTransfer?.setData('text/plain', String(appt.id))
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDragOverDay(event: DragEvent, day: string) {
  if (!dragAppointment.value) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  dragOverDay.value = day
}

function onDropDay(event: DragEvent, day: string) {
  event.preventDefault()
  const appt = dragAppointment.value
  dragOverDay.value = null
  dragAppointment.value = null
  if (!appt) return
  if (day === dayKeyOf(appt.startsAt)) return // même jour : rien à faire
  openReschedule(appt, day)
}

// --- modale de report (aussi ouverte par le drag & drop)
const rescheduleAppointment = ref<AgendaAppointment | null>(null)
const rescheduleDay = ref('')
const rescheduleTime = ref('')
const rescheduling = ref(false)

function openReschedule(appt: AgendaAppointment, day?: string) {
  rescheduleAppointment.value = appt
  rescheduleDay.value = day ?? dayKeyOf(appt.startsAt)
  rescheduleTime.value = formatTime(appt.startsAt)
  toast.info('Report du rendez-vous', `Choisissez la nouvelle heure de ${appt.patientFirstName} ${appt.patientLastName}.`)
}

async function confirmReschedule() {
  if (!rescheduleAppointment.value || !rescheduleDay.value || !rescheduleTime.value) return
  rescheduling.value = true
  try {
    await api(`/api/appointments/${rescheduleAppointment.value.id}/reschedule`, {
      method: 'POST',
      body: { day: rescheduleDay.value, time: rescheduleTime.value },
    })
    toast.ok('Rendez-vous reporté', 'Le patient a été notifié par e-mail.')
    rescheduleAppointment.value = null
    await refresh()
  } catch (e) {
    toast.danger('Report impossible', errorMessage(e))
  } finally {
    rescheduling.value = false
  }
}

const canAct = (appt: AgendaAppointment) => appt.status === 'confirmed'
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Praticien</p>
        <h1 class="h-section mt-1">Mon agenda</h1>
        <p class="mt-1 text-sm text-[var(--muted)]">
          Marquez les consultations effectuées, rédigez vos notes en texte riche,
          ou <strong class="text-[var(--text)]">glissez un rendez-vous vers un autre jour</strong> pour le reporter.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="button secondary" style="min-height: 36px; padding: 0 12px;" @click="shift(view === 'day' ? -1 : -7)">←</button>
        <input v-model="fromDate" type="date" class="rounded-lg px-3 py-1.5 font-mono text-[13px]" aria-label="Aller à la date">
        <button type="button" class="button secondary" style="min-height: 36px; padding: 0 12px;" @click="shift(view === 'day' ? 1 : 7)">→</button>
        <button type="button" class="button ghost" style="min-height: 36px; padding: 0 12px;" @click="fromDate = dayKeyOf(new Date())">Aujourd'hui</button>
        <div class="flex overflow-hidden rounded-lg border border-[var(--line-soft)]" role="tablist" aria-label="Vue">
          <button type="button" role="tab" :aria-selected="view === 'day'" class="px-3 py-1.5 font-mono text-[12px]" :class="view === 'day' ? 'bg-[var(--accent)] font-bold text-[#03121c]' : 'text-[var(--muted)]'" @click="view = 'day'">Jour</button>
          <button type="button" role="tab" :aria-selected="view === 'week'" class="px-3 py-1.5 font-mono text-[12px]" :class="view === 'week' ? 'bg-[var(--accent)] font-bold text-[#03121c]' : 'text-[var(--muted)]'" @click="view = 'week'">Semaine</button>
        </div>
      </div>
    </div>

    <p v-if="status === 'pending'" class="squelette h-40" role="status">Chargement…</p>

    <template v-else>
      <div class="grid gap-4" :class="view === 'day' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-7'">
        <section
          v-for="day in data?.weekdays ?? []"
          :key="day.day"
          class="window min-h-[220px]"
          :class="{ 'drop-target': dragOverDay === day.day }"
          @dragover="onDragOverDay($event, day.day)"
          @dragleave="dragOverDay === day.day && (dragOverDay = null)"
          @drop="onDropDay($event, day.day)"
        >
          <div class="window-bar">
            <div class="window-title capitalize"><span class="prompt">&gt;_</span><span>{{ formatDate(new Date(`${day.day}T12:00:00Z`)) }}</span></div>
          </div>
          <div class="window-inner flex flex-col gap-2">
            <p v-if="!day.appointments.length" class="text-[13px] text-[var(--muted)]">Aucun rendez-vous.</p>
            <div
              v-for="appt in day.appointments"
              :key="appt.id"
              class="rounded-lg border border-[var(--line-soft)] p-3"
              :draggable="canAct(appt)"
              @dragstart="onDragStart($event, appt)"
            >
              <div class="flex items-center justify-between gap-2">
                <p class="tnum flex items-center gap-1.5 text-[13px] font-bold text-[var(--text)]">
                  <Clock :size="13" class="text-[var(--accent)]" aria-hidden="true" />
                  {{ formatTime(appt.startsAt) }}
                </p>
                <span class="pill" :class="appt.status === 'confirmed' ? 'ok' : appt.status === 'completed' ? 'info' : appt.status === 'cancelled' || appt.status === 'no_show' ? 'danger' : 'neutral'">
                  {{ STATUS_LABELS[appt.status] ?? appt.status }}
                </span>
              </div>
              <p class="mt-1 text-sm font-semibold text-[var(--text)]">
                {{ appt.patientFirstName }} {{ appt.patientLastName }}
                <Move v-if="canAct(appt)" :size="12" class="ml-1 inline cursor-grab text-[var(--muted)]" aria-hidden="true" />
              </p>
              <p v-if="appt.reason" class="text-[12px] text-[var(--muted)]">{{ appt.reason }}</p>
              <p v-if="appt.mode === 'video'" class="text-[12px] font-semibold text-[var(--accent)]">Téléconsultation</p>
              <div v-if="appt.status === 'confirmed' && new Date(appt.startsAt) <= new Date()" class="mt-2 flex flex-wrap gap-1.5">
                <button type="button" class="button secondary" style="min-height: 30px; padding: 0 10px; font-size: 12px;" @click="setStatus(appt, 'completed')">Effectué</button>
                <button type="button" class="button danger" style="min-height: 30px; padding: 0 10px; font-size: 12px;" @click="setStatus(appt, 'no_show')">Absent</button>
              </div>
              <button type="button" class="text-link mt-2" style="font-size: 11px;" @click="openNotes(appt)">
                <Stethoscope :size="12" aria-hidden="true" /> notes de consultation
              </button>
            </div>
          </div>
        </section>
        <p v-if="!data?.weekdays.length" class="text-sm text-[var(--muted)]">Aucun rendez-vous sur la période.</p>
      </div>
    </template>

    <!-- Modale notes — éditeur riche TipTap (client-only, repli serveur) -->
    <ClientOnly>
      <UiModal :open="Boolean(notesAppointment)" title="Notes de consultation" size="lg" @close="notesAppointment = null">
        <p v-if="notesAppointment" class="text-sm text-[var(--muted)]">
          {{ notesAppointment.patientFirstName }} {{ notesAppointment.patientLastName }} — {{ formatDateTime(notesAppointment.startsAt) }}
        </p>
        <RichTextEditor
          v-model="noteContent"
          label="Compte-rendu"
          placeholder="Observations, examen, conduite à tenir…"
          :min-height="180"
          :max-characters="4000"
          class="mt-3"
        />
        <template #footer>
          <div class="flex justify-end gap-2">
            <button type="button" class="button ghost" @click="notesAppointment = null">Fermer</button>
            <button type="button" class="button" :disabled="noteSaving" @click="saveNotes">
              <span v-if="noteSaving" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              Enregistrer
            </button>
          </div>
        </template>
      </UiModal>
      <template #fallback>
        <UiModal :open="Boolean(notesAppointment)" title="Notes de consultation" size="lg" @close="notesAppointment = null">
          <p class="text-sm text-[var(--muted)]">Chargement de l'éditeur…</p>
        </UiModal>
      </template>
    </ClientOnly>

    <!-- Modale report (dont glisser-déposer) -->
    <UiModal :open="Boolean(rescheduleAppointment)" title="Reporter ce rendez-vous" @close="rescheduleAppointment = null">
      <p v-if="rescheduleAppointment" class="text-sm text-[var(--muted)]">
        {{ rescheduleAppointment.patientFirstName }} {{ rescheduleAppointment.patientLastName }} — actuellement
        le {{ formatDate(rescheduleAppointment.startsAt) }} à {{ formatTime(rescheduleAppointment.startsAt) }}.
      </p>
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label for="rejour" class="mb-1.5 block text-sm font-semibold">Nouveau jour</label>
          <input id="rejour" v-model="rescheduleDay" type="date" class="w-full">
        </div>
        <div>
          <label for="reheure" class="mb-1.5 block text-sm font-semibold">Nouvelle heure</label>
          <input id="reheure" v-model="rescheduleTime" type="time" class="w-full">
        </div>
      </div>
      <template #footer>
        <div class="flex justify-end gap-2">
          <button type="button" class="button ghost" @click="rescheduleAppointment = null">Annuler</button>
          <button type="button" class="button" :disabled="rescheduling" @click="confirmReschedule">
            <span v-if="rescheduling" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
            Confirmer le report
          </button>
        </div>
      </template>
    </UiModal>
  </div>
</template>
