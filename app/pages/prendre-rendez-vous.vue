<script setup lang="ts">
/** Prise de rendez-vous du cabinet — jour → créneau → confirmation. */
import { CalendarDays, Clock, ArrowLeft } from 'lucide-vue-next'

useHead({ title: 'Prendre rendez-vous' })

const route = useRoute()
const { user } = useAuth()
const toast = useToast()

const { data } = await useFetch('/api/cabinet')
const doctor = computed(() => data.value?.doctor)

// --- parcours de réservation
const selectedDay = ref('')
const selectedTime = ref('')
const selectedMode = ref<'in_person' | 'video'>('in_person')
const selectedReasonId = ref('')
const booking = ref(false)

const availability = ref<{ slots: { time: string; startsAt: string }[]; openDays: string[] } | null>(null)
const availabilityLoading = ref(false)

async function fetchAvailability(day: string) {
  availabilityLoading.value = true
  try {
    const params = new URLSearchParams({ doctorId: String(doctor.value?.id ?? 0), day })
    if (selectedReasonId.value) params.set('reasonId', selectedReasonId.value)
    availability.value = await $fetch(`/api/availability?${params}`)
  } catch {
    availability.value = { slots: [], openDays: [] }
    toast.danger('Créneaux indisponibles', 'Réessayez dans un instant.')
  } finally {
    availabilityLoading.value = false
  }
}

// chargement initial : jours ouverts
onMounted(async () => {
  if (!doctor.value) return
  await fetchAvailability(dayKeyOf(new Date()))
  if (availability.value?.openDays.length && !selectedDay.value) {
    selectedDay.value = availability.value.openDays[0]!
  }
})

watch(selectedDay, async (day) => {
  if (!day || !doctor.value) return
  selectedTime.value = ''
  await fetchAvailability(day)
})

async function book() {
  if (!user.value) {
    await navigateTo(`/connexion?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  if (!selectedDay.value || !selectedTime.value || !doctor.value) return
  booking.value = true
  try {
    await api('/api/appointments', {
      method: 'POST',
      body: {
        doctorId: doctor.value.id,
        day: selectedDay.value,
        time: selectedTime.value,
        mode: selectedMode.value,
        reasonId: selectedReasonId.value ? Number(selectedReasonId.value) : undefined,
      },
    })
    toast.ok('Rendez-vous confirmé', 'Un e-mail de confirmation vous a été envoyé.')
    await navigateTo('/mes-rendez-vous')
  } catch (e) {
    toast.danger('Réservation impossible', errorMessage(e))
    if (selectedDay.value) await fetchAvailability(selectedDay.value)
  } finally {
    booking.value = false
  }
}

const dayLabel = (key: string) => {
  const d = new Date(`${key}T12:00:00Z`)
  return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)
}
</script>

<template>
  <div class="shell-container py-10">
    <div class="window scroll-reveal">
      <div class="window-bar">
        <div class="window-title">
          <span class="prompt">&gt;_</span>
          <span>nouveau.rendez-vous</span>
        </div>
        <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
      </div>

      <div class="window-inner">
        <p class="eyebrow">Réservation en ligne</p>
        <h1 class="h-section mt-2">
          Consultation avec <span class="gradient-text">{{ doctor?.name ?? 'votre praticien' }}</span>
        </h1>
        <p class="lead mt-2">
          Choisissez un jour, puis un créneau libre. Le créneau est verrouillé dès la confirmation.
        </p>

        <!-- Non connecté -->
        <template v-if="!user">
          <div class="mt-8 grid gap-4 sm:grid-cols-2">
            <div class="content-panel p-5">
              <h2 class="text-base font-bold">Vous avez déjà un compte ?</h2>
              <p class="mt-1 text-sm text-[var(--muted)]">Connectez-vous pour réserver en quelques secondes.</p>
              <NuxtLink class="button secondary mt-4" :to="`/connexion?redirect=${encodeURIComponent(route.fullPath)}`">Se connecter</NuxtLink>
            </div>
            <div class="content-panel p-5">
              <h2 class="text-base font-bold">Première consultation ?</h2>
              <p class="mt-1 text-sm text-[var(--muted)]">Créez votre dossier patient — moins d'une minute.</p>
              <NuxtLink class="button mt-4" :to="`/inscription?redirect=${encodeURIComponent(route.fullPath)}`">Créer mon compte</NuxtLink>
            </div>
          </div>
        </template>

        <!-- Parcours de réservation -->
        <template v-else>
          <!-- étape 1 : jour -->
          <fieldset class="mt-8">
            <legend class="eyebrow mb-3">1 — Choisissez le jour</legend>
            <div class="scroll-x flex gap-2 overflow-x-auto pb-2">
              <button
                v-for="day in availability?.openDays ?? []"
                :key="day"
                type="button"
                class="shrink-0 rounded-lg border px-3.5 py-2 font-mono text-[12px] capitalize transition-colors"
                :class="selectedDay === day ? 'border-[var(--accent)] bg-[rgba(31,216,200,0.12)] font-bold text-[var(--accent)]' : 'border-[var(--line-soft)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]'"
                :aria-pressed="selectedDay === day"
                @click="selectedDay = day"
              >
                {{ dayLabel(day) }}
              </button>
            </div>
          </fieldset>

          <!-- étape 2 : créneau -->
          <fieldset class="mt-7">
            <legend class="eyebrow mb-3">2 — Choisissez le créneau</legend>
            <p v-if="!selectedDay" class="text-sm text-[var(--muted)]">Sélectionnez d'abord un jour.</p>
            <p v-else-if="availabilityLoading" class="squelette h-9" role="status">Chargement des créneaux…</p>
            <div v-else-if="availability?.slots.length" class="flex flex-wrap gap-2">
              <button
                v-for="slot in availability.slots"
                :key="slot.startsAt"
                type="button"
                class="tnum rounded-lg border px-3 py-2 font-mono text-[13px] transition-colors"
                :class="selectedTime === slot.time ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[#03121c]' : 'border-[var(--line-soft)] text-[var(--text)] hover:border-[var(--accent)]'"
                :aria-pressed="selectedTime === slot.time"
                @click="selectedTime = slot.time"
              >
                {{ slot.time }}
              </button>
            </div>
            <p v-else-if="selectedDay" class="text-sm text-[var(--muted)]">Aucun créneau disponible ce jour-là — essayez un autre jour.</p>
          </fieldset>

          <!-- étape 3 : motif + type -->
          <fieldset class="mt-7">
            <legend class="eyebrow mb-3">3 — Détails de la consultation</legend>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="reason" class="mb-1.5 block text-sm font-semibold">Motif</label>
                <select id="reason" v-model="selectedReasonId" class="w-full">
                  <option value="">Consultation standard</option>
                  <option v-for="reason in data?.reasons ?? []" :key="reason.id" :value="String(reason.id)">
                    {{ reason.label }} ({{ reason.durationMinutes }} min)
                  </option>
                </select>
              </div>
              <div>
                <span class="mb-1.5 block text-sm font-semibold">Type</span>
                <div class="grid grid-cols-2 gap-2">
                  <label class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm" :class="selectedMode === 'in_person' ? 'border-[var(--accent)] bg-[rgba(31,216,200,0.1)] font-semibold' : 'border-[var(--line-soft)]'">
                    <input v-model="selectedMode" type="radio" value="in_person" name="mode" class="accent-[var(--accent)]">
                    Au cabinet
                  </label>
                  <label class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm" :class="selectedMode === 'video' ? 'border-[var(--accent)] bg-[rgba(31,216,200,0.1)] font-semibold' : 'border-[var(--line-soft)]'">
                    <input v-model="selectedMode" type="radio" value="video" name="mode" class="accent-[var(--accent)]">
                    Visioconférence
                  </label>
                </div>
              </div>
            </div>
          </fieldset>

          <!-- confirmation -->
          <div class="mt-9 flex flex-wrap items-center gap-4 border-t border-[rgba(94,190,220,0.12)] pt-6">
            <button type="button" class="button" :disabled="!selectedTime || booking" :aria-disabled="!selectedTime || booking" @click="book">
              <Clock v-if="!booking" :size="16" aria-hidden="true" />
              <span v-else class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              {{ selectedTime ? `Réserver le ${dayLabel(selectedDay)} à ${selectedTime}` : 'Choisissez un créneau' }}
            </button>
            <p class="text-[12px] text-[var(--muted)]">
              Réservation jusqu'à 2 h avant le créneau · annulation gratuite jusqu'à 24 h avant.
            </p>
          </div>
        </template>
      </div>
    </div>

    <NuxtLink to="/" class="text-link mt-6">
      <ArrowLeft :size="13" aria-hidden="true" /> retour à l'accueil
    </NuxtLink>
  </div>
</template>
