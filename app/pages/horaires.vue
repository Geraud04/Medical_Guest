<script setup lang="ts">
/** Horaires hebdomadaires + indisponibilités/congés du praticien. */
useHead({ title: 'Mes horaires' })
definePageMeta({ layout: 'espace' })

const toast = useToast()

interface Schedule { id: number; weekday: number; startTime: string; endTime: string }
interface TimeOff { id: number; startsAt: string; endsAt: string; kind: string; reason: string | null }

const { data: schedulesData, refresh: refreshSchedules } = await useFetch<{ schedules: Schedule[] }>('/api/doctor/schedules')
const { data: timeOffsData, refresh: refreshTimeOffs } = await useFetch<{ timeOffs: TimeOff[] }>('/api/doctor/timeoffs')

const WEEKDAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const newSchedule = reactive({ weekday: '1', startTime: '08:00', endTime: '12:00' })
const adding = ref(false)

async function addSchedule() {
  adding.value = true
  try {
    await api('/api/doctor/schedules', {
      method: 'POST',
      body: { weekday: Number(newSchedule.weekday), startTime: newSchedule.startTime, endTime: newSchedule.endTime },
    })
    toast.ok('Plage ajoutée')
    await refreshSchedules()
  } catch (e) {
    toast.danger('Ajout impossible', errorMessage(e))
  } finally {
    adding.value = false
  }
}

async function removeSchedule(id: number) {
  try {
    await api(`/api/doctor/schedules?id=${id}`, { method: 'DELETE' })
    toast.ok('Plage retirée')
    await refreshSchedules()
  } catch (e) {
    toast.danger('Suppression impossible', errorMessage(e))
  }
}

const newTimeOff = reactive({ from: '', to: '', kind: 'unavailable', reason: '' })

async function addTimeOff() {
  try {
    await api('/api/doctor/timeoffs', {
      method: 'POST',
      body: { from: newTimeOff.from, to: newTimeOff.to, kind: newTimeOff.kind, reason: newTimeOff.reason || undefined },
    })
    toast.ok('Indisponibilité enregistrée', 'Les créneaux correspondants sont immédiatement bloqués.')
    newTimeOff.from = ''
    newTimeOff.to = ''
    newTimeOff.reason = ''
    await refreshTimeOffs()
  } catch (e) {
    toast.danger('Enregistrement impossible', errorMessage(e))
  }
}

async function removeTimeOff(id: number) {
  try {
    await api(`/api/doctor/timeoffs?id=${id}`, { method: 'DELETE' })
    toast.ok('Indisponibilité retirée')
    await refreshTimeOffs()
  } catch (e) {
    toast.danger('Suppression impossible', errorMessage(e))
  }
}

const groupedSchedules = computed(() => {
  const byDay = new Map<number, Schedule[]>()
  for (const s of schedulesData.value?.schedules ?? []) {
    const list = byDay.get(s.weekday) ?? []
    list.push(s)
    byDay.set(s.weekday, list)
  }
  return byDay
})
</script>

<template>
  <div>
    <UiPageHeader
      eyebrow="Praticien"
      title="Mes horaires"
      description="Vos horaires hebdomadaires génèrent automatiquement les créneaux réservables. Bloquez vos indisponibilités et congés."
    />

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Horaires -->
      <UiCard>
        <p class="sur-titre mb-4">Horaires hebdomadaires</p>
        <div class="flex flex-col gap-2">
          <template v-for="day in [1, 2, 3, 4, 5, 6, 0]" :key="day">
            <div class="flex items-center justify-between gap-2 rounded-lg border border-ardoise-200 px-3 py-2">
              <span class="w-24 text-sm font-semibold text-ardoise-800">{{ WEEKDAY_NAMES[day] }}</span>
              <div class="flex flex-1 flex-wrap gap-1.5">
                <span v-for="s in groupedSchedules.get(day) ?? []" :key="s.id" class="tnum inline-flex items-center gap-1 rounded-full bg-primaire-50 px-2.5 py-1 text-xs font-semibold text-primaire-800">
                  {{ s.startTime }}–{{ s.endTime }}
                  <button type="button" class="text-primaire-400 hover:text-erreur" :aria-label="`Retirer ${s.startTime}`" @click="removeSchedule(s.id)">✕</button>
                </span>
                <span v-if="!groupedSchedules.get(day)?.length" class="text-xs text-ardoise-400">Fermé</span>
              </div>
            </div>
          </template>
        </div>

        <form class="mt-5 grid gap-3 sm:grid-cols-4" @submit.prevent="addSchedule">
          <UiSelect v-model="newSchedule.weekday" label="Jour" :options="[1, 2, 3, 4, 5, 6, 0].map((d) => ({ value: String(d), label: WEEKDAY_NAMES[d] }))" />
          <UiInput v-model="newSchedule.startTime" label="Début" type="time" />
          <UiInput v-model="newSchedule.endTime" label="Fin" type="time" />
          <div class="flex items-end">
            <UiButton type="submit" :loading="adding" class="w-full">Ajouter</UiButton>
          </div>
        </form>
      </UiCard>

      <!-- Indisponibilités -->
      <UiCard>
        <p class="sur-titre mb-4">Indisponibilités et congés</p>
        <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="addTimeOff">
          <UiInput v-model="newTimeOff.from" label="Du" type="date" required />
          <UiInput v-model="newTimeOff.to" label="Au" type="date" required />
          <UiSelect v-model="newTimeOff.kind" label="Type" :options="[{ value: 'unavailable', label: 'Indisponible' }, { value: 'holiday', label: 'Congé (jour masqué)' }]" />
          <UiInput v-model="newTimeOff.reason" label="Motif (optionnel)" />
          <div class="sm:col-span-2">
            <UiButton type="submit">Bloquer cette période</UiButton>
          </div>
        </form>

        <div class="mt-5 flex flex-col gap-2">
          <div v-for="timeOff in timeOffsData?.timeOffs ?? []" :key="timeOff.id" class="flex items-center justify-between gap-2 rounded-lg border border-ardoise-200 px-3 py-2 text-sm">
            <div>
              <p class="font-semibold capitalize text-ardoise-800">
                {{ formatDate(new Date(timeOff.startsAt)) }} → {{ formatDate(new Date(timeOff.endsAt)) }}
              </p>
              <p class="text-xs text-ardoise-500">{{ timeOff.kind === 'holiday' ? 'Congé' : 'Indisponible' }}{{ timeOff.reason ? ` — ${timeOff.reason}` : '' }}</p>
            </div>
            <button type="button" class="rounded-lg p-1.5 text-ardoise-400 hover:text-erreur" aria-label="Retirer" @click="removeTimeOff(timeOff.id)">✕</button>
          </div>
          <p v-if="!timeOffsData?.timeOffs.length" class="text-sm text-ardoise-500">Aucune indisponibilité à venir.</p>
        </div>
      </UiCard>
    </div>
  </div>
</template>
