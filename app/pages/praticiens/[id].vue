<script setup lang="ts">
/** Fiche praticien + parcours de réservation (jour → créneau → confirmation). */
const route = useRoute()
const { user } = useAuth()
const toast = useToast()
const id = Number.parseInt(String(route.params.id), 10)

const { data, error } = await useFetch(() => `/api/doctors/${id}`)
if (error.value) {
  throw createError({ statusCode: 404, statusMessage: 'Praticien introuvable.', fatal: true })
}

const doctor = computed(() => data.value?.doctor)
const reasons = computed(() => data.value?.reasons ?? [])

const weekdayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

// --- parcours de réservation
const selectedDay = ref('')
const selectedTime = ref('')
const selectedMode = ref<'in_person' | 'video'>('in_person')
const selectedReasonId = ref('')
const booking = ref(false)

const availability = ref<{ slots: { time: string; startsAt: string }[]; openDays: string[] } | null>(null)
const availabilityLoading = ref(false)

// chargement initial : jours ouverts (sans jour sélectionné)
onMounted(async () => {
  availabilityLoading.value = true
  try {
    availability.value = await $fetch(`/api/availability?doctorId=${id}&day=${dayKeyOf(new Date())}`)
    if (availability.value.openDays.length > 0 && !selectedDay.value) {
      selectedDay.value = availability.value.openDays[0]!
    }
  } catch {
    availability.value = { slots: [], openDays: [] }
  } finally {
    availabilityLoading.value = false
  }
})

watch(selectedDay, async (day) => {
  if (!day) return
  selectedTime.value = ''
  availabilityLoading.value = true
  try {
    const params = new URLSearchParams({ doctorId: String(id), day })
    if (selectedReasonId.value) params.set('reasonId', selectedReasonId.value)
    availability.value = await $fetch(`/api/availability?${params}`)
  } catch {
    availability.value = { slots: [], openDays: [] }
    toast.danger('Créneaux indisponibles', 'Réessayez dans un instant.')
  } finally {
    availabilityLoading.value = false
  }
})

async function book() {
  if (!user.value) {
    await navigateTo(`/connexion?redirect=${encodeURIComponent(route.fullPath)}`)
    return
  }
  if (!selectedDay.value || !selectedTime.value) return
  booking.value = true
  try {
    await api('/api/appointments', {
      method: 'POST',
      body: {
        doctorId: id,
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
    // rafraîchir les créneaux (le créneau a pu être pris entre-temps)
    if (selectedDay.value) selectedDay.value = selectedDay.value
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
  <div class="mx-auto max-w-6xl px-4 py-10">
    <NuxtLink to="/praticiens" class="text-sm font-semibold text-primaire-700 hover:underline">← Retour à l'annuaire</NuxtLink>

    <div v-if="doctor" class="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
      <!-- Fiche -->
      <div>
        <div class="flex items-center gap-4">
          <UiAvatar :first-name="doctor.firstName" :last-name="doctor.lastName" size="lg" />
          <div>
            <h1 class="text-2xl font-bold text-ardoise-900">Dr {{ doctor.firstName }} {{ doctor.lastName }}</h1>
            <p class="font-semibold text-accent-600">{{ doctor.specialty ?? 'Médecine générale' }}</p>
            <p v-if="doctor.location" class="text-sm text-ardoise-600">{{ doctor.location }}{{ doctor.city ? ` — ${doctor.city}` : '' }}</p>
          </div>
        </div>

        <p class="mt-6 text-ardoise-700">{{ doctor.biography || 'Consultations sur rendez-vous.' }}</p>

        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          <UiCard>
            <p class="sur-titre">Tarif de consultation</p>
            <p class="mt-1 text-xl font-bold tnum">
              {{ doctor.consultationFeeCents ? formatAmount(doctor.consultationFeeCents, doctor.currency) : 'Non facturé en ligne' }}
            </p>
            <p class="text-xs text-ardoise-500">Paiement en ligne sécurisé (FedaPay) ou sur place.</p>
          </UiCard>
          <UiCard>
            <p class="sur-titre">Durée standard</p>
            <p class="mt-1 text-xl font-bold tnum">{{ doctor.defaultDurationMinutes }} min</p>
            <p class="text-xs text-ardoise-500">Selon le motif de consultation.</p>
          </UiCard>
        </div>

        <UiCard class="mt-6" :padded="false">
          <div class="border-b border-ardoise-100 px-5 py-4">
            <p class="sur-titre">Horaires de consultation</p>
          </div>
          <dl class="divide-y divide-ardoise-100 px-5">
            <div v-for="(schedule, index) in doctor.schedules" :key="index" class="flex items-center justify-between py-2.5 text-sm">
              <dt class="font-semibold text-ardoise-800">{{ weekdayNames[schedule.weekday] }}</dt>
              <dd class="tnum text-ardoise-600">{{ schedule.startTime }} — {{ schedule.endTime }}</dd>
            </div>
            <p v-if="!doctor.schedules.length" class="py-4 text-sm text-ardoise-500">Horaires non communiqués.</p>
          </dl>
        </UiCard>
      </div>

      <!-- Réservation -->
      <UiCard class="h-fit lg:sticky lg:top-24">
        <p class="sur-titre">Prendre rendez-vous</p>

        <template v-if="!user">
          <p class="mt-3 text-sm text-ardoise-600">Connectez-vous ou créez un compte pour réserver — cela prend moins d'une minute.</p>
          <UiButton class="mt-4 w-full" :to="`/connexion?redirect=${encodeURIComponent(route.fullPath)}`">Se connecter pour réserver</UiButton>
          <UiButton class="mt-2 w-full" variant="outline" to="/inscription">Créer un compte</UiButton>
        </template>

        <template v-else>
          <!-- motif -->
          <UiSelect
            v-if="reasons.length"
            v-model="selectedReasonId"
            label="Motif de consultation"
            class="mt-3"
            :options="[{ value: '', label: 'Consultation standard' }, ...reasons.map((r) => ({ value: String(r.id), label: `${r.label} (${r.durationMinutes} min)` }))]"
          />

          <!-- mode -->
          <fieldset class="mt-4">
            <legend class="mb-1.5 text-sm font-semibold text-ardoise-800">Type de rendez-vous</legend>
            <div class="grid grid-cols-2 gap-2">
              <label class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm" :class="selectedMode === 'in_person' ? 'border-primaire-600 bg-primaire-50 font-semibold' : 'border-ardoise-300'">
                <input v-model="selectedMode" type="radio" value="in_person" name="mode" class="accent-primaire-700">
                Au cabinet
              </label>
              <label class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm" :class="selectedMode === 'video' ? 'border-primaire-600 bg-primaire-50 font-semibold' : 'border-ardoise-300'">
                <input v-model="selectedMode" type="radio" value="video" name="mode" class="accent-primaire-700">
                Visioconférence
              </label>
            </div>
          </fieldset>

          <!-- jour -->
          <fieldset class="mt-4">
            <legend class="mb-1.5 text-sm font-semibold text-ardoise-800">Jour</legend>
            <div class="scroll-x flex gap-2 overflow-x-auto pb-2">
              <button
                v-for="day in availability?.openDays ?? []"
                :key="day"
                type="button"
                class="shrink-0 rounded-lg border px-3 py-2 text-sm capitalize"
                :class="selectedDay === day ? 'border-primaire-600 bg-primaire-50 font-bold' : 'border-ardoise-300 hover:bg-ardoise-100'"
                :aria-pressed="selectedDay === day"
                @click="selectedDay = day"
              >
                {{ dayLabel(day) }}
              </button>
            </div>
          </fieldset>

          <!-- créneaux -->
          <div class="mt-4">
            <p class="mb-1.5 text-sm font-semibold text-ardoise-800">Créneaux disponibles</p>
            <p v-if="!selectedDay" class="text-sm text-ardoise-500">Choisissez d'abord un jour.</p>
            <p v-else-if="availabilityLoading" class="squelette h-8" role="status">Chargement…</p>
            <div v-else-if="availability?.slots.length" class="grid grid-cols-3 gap-2">
              <button
                v-for="slot in availability.slots"
                :key="slot.startsAt"
                type="button"
                class="tnum rounded-lg border px-2 py-2 text-sm"
                :class="selectedTime === slot.time ? 'border-primaire-600 bg-primaire-800 font-bold text-white' : 'border-ardoise-300 hover:bg-ardoise-100'"
                :aria-pressed="selectedTime === slot.time"
                @click="selectedTime = slot.time"
              >
                {{ slot.time }}
              </button>
            </div>
            <p v-else-if="selectedDay" class="text-sm text-ardoise-500">Aucun créneau disponible ce jour-là.</p>
          </div>

          <UiButton class="mt-5 w-full" size="lg" :disabled="!selectedTime || booking" :loading="booking" @click="book">
            Réserver {{ selectedTime ? `le ${dayLabel(selectedDay)} à ${selectedTime}` : '' }}
          </UiButton>
          <p class="mt-2 text-xs text-ardoise-500">Réservation possible jusqu'à 2 h avant le créneau. Annulation gratuite jusqu'à 24 h avant.</p>
        </template>
      </UiCard>
    </div>
  </div>
</template>
