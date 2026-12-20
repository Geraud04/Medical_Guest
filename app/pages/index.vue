<script setup lang="ts">
/** Site du cabinet — la vitrine du médecin avec sa prise de RDV intégrée. */
import { CalendarDays, Clock, MapPin, Phone, Stethoscope, Video, CreditCard, BellRing, ShieldCheck, ArrowRight, BadgeCheck } from 'lucide-vue-next'

useHead({
  title: 'Accueil',
  meta: [{ name: 'description', content: 'Consultations sur rendez-vous : réservez votre créneau en ligne en deux minutes, et venez à l\'heure convenue.' }],
})

interface CabinetData {
  configured: boolean
  doctor: {
    id: number
    name: string
    firstName: string
    lastName: string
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
  presentation: { tagline: string | null; about: string | null }
}

const { data } = await useFetch<CabinetData>('/api/cabinet')
const doctor = computed(() => data.value?.doctor)
const WEEKDAY_NAMES = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const groupedSchedules = computed(() => {
  const byDay = new Map<number, { startTime: string; endTime: string }[]>()
  for (const s of data.value?.schedules ?? []) {
    const list = byDay.get(s.weekday) ?? []
    list.push({ startTime: s.startTime, endTime: s.endTime })
    byDay.set(s.weekday, list)
  }
  return [1, 2, 3, 4, 5, 6, 0]
    .filter((d) => byDay.has(d))
    .map((d) => ({ weekday: d, slots: byDay.get(d)! }))
})

const features = [
  { icon: CalendarDays, title: 'Rendez-vous en ligne', text: 'Choisissez votre créneau en temps réel — il est verrouillé pour vous dès la confirmation.' },
  { icon: BellRing, title: 'Rappel la veille', text: 'Un e-mail de confirmation immédiat, un rappel 24 heures avant la consultation.' },
  { icon: Video, title: 'Téléconsultation', text: 'Certains motifs se suivent en visioconférence, sans vous déplacer.' },
  { icon: ShieldCheck, title: 'Données protégées', text: 'Vos informations restent au cabinet : hébergement chiffré, accès journalisé.' },
]
</script>

<template>
  <div class="shell-container">
    <!-- HERO -->
    <section class="hero relative grid gap-5 py-12 lg:grid-cols-[minmax(230px,.8fr)_minmax(400px,1.7fr)_minmax(230px,.8fr)] lg:py-16" style="align-items: stretch;">
      <!-- Colonne identité -->
      <div class="scroll-reveal flex flex-col justify-between gap-4">
        <div>
          <p class="eyebrow">Cabinet médical</p>
          <h1 class="mt-3 text-2xl font-bold leading-tight tracking-tight">
            <template v-if="doctor">{{ doctor.name }}</template>
            <template v-else>Le cabinet</template>
          </h1>
          <p v-if="doctor" class="mt-1 font-mono text-[12px] uppercase tracking-[0.12em] text-[var(--accent)]">
            {{ doctor.specialty }}
          </p>
        </div>
        <div v-if="doctor?.registrationNumber" class="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
          <BadgeCheck :size="14" class="text-[var(--accent)]" aria-hidden="true" />
          Inscrit à l'ordre · {{ doctor.registrationNumber }}
        </div>
        <NuxtLink to="/prendre-rendez-vous" class="button lg:hidden">
          <CalendarDays :size="16" aria-hidden="true" /> Prendre rendez-vous
        </NuxtLink>
      </div>

      <!-- Fenêtre principale -->
      <div class="window spot scroll-reveal">
        <div class="window-bar">
          <div class="window-title"><span class="prompt">&gt;_</span><span>consultations.ouvertes</span></div>
          <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
        </div>
        <div class="window-inner">
          <p class="h-hero gradient-text">
            <template v-if="data?.presentation?.tagline">{{ data.presentation.tagline }}</template>
            <template v-else>Vos rendez-vous, <br>réservés en deux minutes</template>
          </p>
          <p class="lead mt-5">
            <template v-if="data?.presentation?.about">{{ data.presentation.about }}</template>
            <template v-else-if="doctor?.biography">{{ doctor.biography }}</template>
            <template v-else>Consultations sur rendez-vous au cabinet.</template>
          </p>
          <div class="mt-7 flex flex-wrap items-center gap-3">
            <NuxtLink to="/prendre-rendez-vous" class="button hidden lg:inline-flex">
              <CalendarDays :size="16" aria-hidden="true" /> Prendre rendez-vous
              <ArrowRight :size="15" aria-hidden="true" />
            </NuxtLink>
            <NuxtLink to="/le-cabinet" class="button secondary">Découvrir le cabinet</NuxtLink>
            <span v-if="doctor?.consultationFeeCents" class="pill ok tnum">
              Consultation {{ formatAmount(doctor.consultationFeeCents, doctor.currency) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Colonne horaires -->
      <div class="window scroll-reveal flex flex-col">
        <div class="window-bar">
          <div class="window-title"><span class="prompt">&gt;_</span><span>horaires.js</span></div>
          <div class="window-controls" aria-hidden="true"><i /><i /><i /></div>
        </div>
        <div class="window-inner flex flex-1 flex-col gap-2.5 font-mono text-[12px]">
          <div v-for="day in groupedSchedules" :key="day.weekday" class="flex items-center justify-between gap-2">
            <span class="text-[var(--text)]">{{ WEEKDAY_NAMES[day.weekday] }}</span>
            <span class="tnum text-[var(--muted)]">
              <template v-for="(slot, i) in day.slots" :key="i"><span v-if="i > 0"> · </span>{{ slot.startTime }}–{{ slot.endTime }}</template>
            </span>
          </div>
          <p v-if="!groupedSchedules.length" class="text-[var(--muted)]">Horaires à venir.</p>
          <div v-if="data?.location?.city" class="mt-auto flex items-center gap-2 border-t border-[rgba(94,190,220,0.12)] pt-3 text-[var(--muted)]">
            <MapPin :size="14" class="shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>{{ data.location.address ? `${data.location.address}, ` : '' }}{{ data.location.city }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 4 ATOUTS -->
    <section class="section">
      <div class="panel-row">
        <div v-for="feature in features" :key="feature.title" class="window spot scroll-reveal">
          <div class="window-inner">
            <component :is="feature.icon" :size="20" class="text-[var(--accent)]" aria-hidden="true" />
            <h3 class="mt-3 text-[15px] font-bold">{{ feature.title }}</h3>
            <p class="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">{{ feature.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- MOTIFS DE CONSULTATION -->
    <section v-if="data?.reasons?.length" class="section">
      <div class="section-head">
        <div>
          <p class="eyebrow">Consultations</p>
          <h2 class="h-section mt-1">Motifs proposés</h2>
        </div>
        <p class="section-sub">// durées indicatives par motif</p>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="reason in data.reasons" :key="reason.id" class="window spot scroll-reveal">
          <div class="window-inner flex items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--line-soft)] bg-[rgba(31,216,200,0.08)]">
                <Stethoscope :size="16" class="text-[var(--accent)]" aria-hidden="true" />
              </span>
              <span class="text-sm font-semibold">{{ reason.label }}</span>
            </div>
            <span class="pill tnum">{{ reason.durationMinutes }} min</span>
          </div>
        </div>
      </div>
    </section>

    <!-- BANDEAU FINAL -->
    <section class="section">
      <div class="window spot scroll-reveal">
        <div class="window-inner flex flex-col items-center gap-4 py-6 text-center">
          <h2 class="h-section">Un créneau libre vous attend</h2>
          <p class="lead mx-auto">Réservez en ligne, recevez votre confirmation par e-mail, et présentez-vous à l'heure convenue. En cas d'urgence vitale, appelez le <strong class="tnum text-[var(--danger)]">112</strong>.</p>
          <NuxtLink to="/prendre-rendez-vous" class="button">
            <CalendarDays :size="16" aria-hidden="true" /> Prendre rendez-vous
            <ArrowRight :size="15" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
