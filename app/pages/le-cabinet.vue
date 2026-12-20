<script setup lang="ts">
/** Le cabinet — infos pratiques : lieu, horaires détaillés, tarifs, praticien. */
import { MapPin, Phone, Clock, CreditCard, Stethoscope, BadgeCheck } from 'lucide-vue-next'

useHead({
  title: 'Le cabinet',
  meta: [{ name: 'description', content: 'Informations pratiques du cabinet : adresse, horaires de consultation, tarifs et motifs.' },
  ],
})

interface CabinetData {
  configured: boolean
  doctor: {
    id: number
    name: string
    specialty: string
    biography: string | null
    consultationFeeCents: number | null
    currency: string
    defaultDurationMinutes: number
    registrationNumber: string | null
  }
  location: { name: string | null; address: string | null; city: string | null; phone: string | null }
  schedules: { weekday: number; startTime: string; endTime: string }[]
  reasons: { id: number; label: string; durationMinutes: number }[]
}

const { data } = await useFetch<CabinetData>('/api/cabinet')
const WEEKDAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const groupedSchedules = computed(() => {
  const byDay = new Map<number, { startTime: string; endTime: string }[]>()
  for (const s of data.value?.schedules ?? []) {
    const list = byDay.get(s.weekday) ?? []
    list.push({ startTime: s.startTime, endTime: s.endTime })
    byDay.set(s.weekday, list)
  }
  return [1, 2, 3, 4, 5, 6, 0].map((d) => ({ weekday: d, slots: byDay.get(d) ?? [] }))
})
</script>

<template>
  <div class="shell-container py-10">
    <div class="scroll-reveal">
      <p class="eyebrow">Informations pratiques</p>
      <h1 class="h-hero mt-2">Le <span class="gradient-text">cabinet</span></h1>
      <p class="lead mt-3">Tout ce qu'il faut savoir avant votre venue : adresse, horaires, tarifs et motifs de consultation.</p>
    </div>

    <div class="mt-10 grid gap-4 lg:grid-cols-2">
      <!-- Praticien -->
      <div class="window spot scroll-reveal">
        <div class="window-bar">
          <div class="window-title"><span class="prompt">&gt;_</span><span>praticien.json</span></div>
          <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
        </div>
        <div class="window-inner">
          <div class="flex items-center gap-3">
            <span class="grid h-11 w-11 place-items-center rounded-xl border border-[var(--line)] bg-[rgba(31,216,200,0.1)]">
              <Stethoscope :size="20" class="text-[var(--accent)]" aria-hidden="true" />
            </span>
            <div>
              <h2 class="text-lg font-bold">{{ data?.doctor?.name }}</h2>
              <p class="font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--accent)]">{{ data?.doctor?.specialty }}</p>
            </div>
          </div>
          <p class="mt-4 text-sm leading-relaxed text-[var(--muted)]">{{ data?.doctor?.biography || 'Consultations sur rendez-vous.' }}</p>
          <p v-if="data?.doctor?.registrationNumber" class="mt-4 flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
            <BadgeCheck :size="14" class="text-[var(--accent)]" aria-hidden="true" />
            Inscrit à l'ordre · {{ data.doctor.registrationNumber }}
          </p>
          <NuxtLink to="/prendre-rendez-vous" class="button mt-6">Prendre rendez-vous</NuxtLink>
        </div>
      </div>

      <!-- Coordonnées -->
      <div class="window spot scroll-reveal">
        <div class="window-bar">
          <div class="window-title"><span class="prompt">&gt;_</span><span>adresse.map</span></div>
          <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
        </div>
        <div class="window-inner flex flex-col gap-4">
          <div class="flex items-start gap-3">
            <MapPin :size="18" class="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <p class="text-sm font-bold">{{ data?.location?.name || 'Cabinet médical' }}</p>
              <p class="text-sm text-[var(--muted)]">{{ data?.location?.address }}<template v-if="data?.location?.address && data?.location?.city">, </template>{{ data?.location?.city }}</p>
            </div>
          </div>
          <div v-if="data?.location?.phone" class="flex items-center gap-3">
            <Phone :size="18" class="shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <a :href="`tel:${data.location.phone}`" class="tnum text-sm font-semibold text-[var(--text)] hover:text-[var(--accent)]">{{ data.location.phone }}</a>
          </div>
          <div class="flex items-start gap-3">
            <Clock :size="18" class="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <p class="text-sm text-[var(--muted)]">Consultations strictement sur rendez-vous — réservez en ligne pour garantir votre créneau.</p>
          </div>
          <div class="flex items-start gap-3 border-t border-[rgba(94,190,220,0.12)] pt-4">
            <CreditCard :size="18" class="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <div>
              <p v-if="data?.doctor?.consultationFeeCents" class="tnum text-sm font-bold">
                Consultation : {{ formatAmount(data.doctor.consultationFeeCents, data.doctor.currency) }}
              </p>
              <p class="text-[12px] text-[var(--muted)]">Paiement en ligne sécurisé (FedaPay) ou sur place.</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Horaires détaillés -->
    <div class="window spot scroll-reveal mt-4">
      <div class="window-bar">
        <div class="window-title"><span class="prompt">&gt;_</span><span>horaires.semaine</span></div>
        <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
      </div>
      <div class="window-inner">
        <dl class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div v-for="day in groupedSchedules" :key="day.weekday" class="flex items-center justify-between gap-2 rounded-lg border border-[rgba(94,190,220,0.1)] px-3 py-2.5 font-mono text-[12px]">
            <dt :class="day.slots.length ? 'text-[var(--text)]' : 'text-[var(--muted)]'">{{ WEEKDAY_NAMES[day.weekday] }}</dt>
            <dd v-if="day.slots.length" class="tnum text-right text-[var(--muted)]">
              <template v-for="(slot, i) in day.slots" :key="i"><span v-if="i > 0"><br></span>{{ slot.startTime }}–{{ slot.endTime }}</template>
            </dd>
            <dd v-else class="text-[var(--muted)]">fermé</dd>
          </div>
        </dl>
      </div>
    </div>

    <!-- Motifs -->
    <div v-if="data?.reasons?.length" class="window spot scroll-reveal mt-4">
      <div class="window-bar">
        <div class="window-title"><span class="prompt">&gt;_</span><span>motifs.consultation</span></div>
        <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
      </div>
      <div class="window-inner flex flex-wrap gap-2">
        <span v-for="reason in data.reasons" :key="reason.id" class="tag">{{ reason.label }} · {{ reason.durationMinutes }} min</span>
      </div>
    </div>
  </div>
</template>
