<script setup lang="ts">
/** Tableau de bord secrétariat/admin. */
useHead({ title: 'Tableau de bord' })
definePageMeta({ layout: 'espace' })

interface Stats {
  todayAppointments: number
  upcomingAppointments: number
  patients: number
  activeDoctors: number
  noShows: number
  paidTotalCents: number
  pendingPayments: number
  emailsSent: number
}

const { data } = await useFetch<Stats>('/api/admin/stats')
</script>

<template>
  <div>
    <UiPageHeader
      eyebrow="Secrétariat"
      title="Tableau de bord"
      description="Activité du cabinet en un coup d'œil."
    >
      <template #actions>
        <UiButton to="/admin/rendez-vous">Voir les rendez-vous</UiButton>
      </template>
    </UiPageHeader>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <UiStat label="RDV aujourd'hui" :value="data?.todayAppointments ?? '—'" />
      <UiStat label="RDV à venir" :value="data?.upcomingAppointments ?? '—'" />
      <UiStat label="Patients inscrits" :value="data?.patients ?? '—'" />
      <UiStat label="Praticiens actifs" :value="data?.activeDoctors ?? '—'" />
      <UiStat label="Paiements encaissés" :value="data ? formatAmount(data.paidTotalCents) : '—'" />
      <UiStat label="Paiements en attente" :value="data?.pendingPayments ?? '—'" hint="Réconciliés chaque nuit" />
      <UiStat label="Absences (no-show)" :value="data?.noShows ?? '—'" />
      <UiStat label="E-mails envoyés" :value="data?.emailsSent ?? '—'" />
    </div>

    <div class="mt-8 grid gap-4 sm:grid-cols-2">
      <UiCard interactive>
        <p class="sur-titre">Rendez-vous</p>
        <h2 class="mt-1 font-bold text-ardoise-900">Gérer le planning</h2>
        <p class="mt-1 text-sm text-ardoise-600">Rechercher, annuler, réserver au nom d'un patient.</p>
        <UiButton class="mt-3" size="sm" to="/admin/rendez-vous">Ouvrir</UiButton>
      </UiCard>
      <UiCard interactive>
        <p class="sur-titre">Comptes</p>
        <h2 class="mt-1 font-bold text-ardoise-900">Patients & utilisateurs</h2>
        <p class="mt-1 text-sm text-ardoise-600">Rechercher un patient, désactiver un compte.</p>
        <UiButton class="mt-3" size="sm" to="/admin/utilisateurs">Ouvrir</UiButton>
      </UiCard>
    </div>
  </div>
</template>
