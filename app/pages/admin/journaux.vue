<script setup lang="ts">
/** Journaux — audit des actions et journal des e-mails. */
useHead({ title: 'Journaux' })
definePageMeta({ layout: 'espace' })

const journal = ref<'audit' | 'emails'>('audit')
const page = ref(1)

interface AuditEntry {
  id: number
  actorRole: string
  actorFirstName: string | null
  actorLastName: string | null
  action: string
  entityType: string
  entityId: string | null
  patientId: number | null
  detail: string | null
  createdAt: string
}
interface EmailEntry {
  id: number
  email: string
  template: string
  subject: string
  status: string
  error: string | null
  createdAt: string
}

const query = computed(() => `journal=${journal.value}&page=${page.value}&taille=30`)
const { data, status: loading } = await useFetch<{ entries: (AuditEntry | EmailEntry)[] }>(
  () => `/api/admin/journals?${query.value}`,
  { watch: [query] },
)

const actionLabels: Record<string, string> = {
  read: 'Consultation',
  create: 'Création',
  update: 'Modification',
  delete: 'Suppression',
  login: 'Connexion',
  logout: 'Déconnexion',
  login_failed: 'Échec de connexion',
  export: 'Export',
  purge: 'Purge RGPD',
  payment: 'Paiement',
}
</script>

<template>
  <div>
    <UiPageHeader eyebrow="Administration" title="Journaux" description="Traçabilité complète : actions sur les données et envois d'e-mails." />

    <div class="mb-4 flex gap-2" role="tablist" aria-label="Type de journal">
      <button
        type="button"
        role="tab"
        :aria-selected="journal === 'audit'"
        class="rounded-lg px-4 py-2 text-sm font-semibold"
        :class="journal === 'audit' ? 'bg-primaire-800 text-white' : 'border border-ardoise-200 bg-white text-ardoise-700'"
        @click="journal = 'audit'; page = 1"
      >
        Audit
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="journal === 'emails'"
        class="rounded-lg px-4 py-2 text-sm font-semibold"
        :class="journal === 'emails' ? 'bg-primaire-800 text-white' : 'border border-ardoise-200 bg-white text-ardoise-700'"
        @click="journal = 'emails'; page = 1"
      >
        E-mails
      </button>
    </div>

    <p v-if="loading === 'pending'" class="squelette h-32" role="status">Chargement…</p>

    <UiCard v-else-if="journal === 'audit'" :padded="false">
      <ul class="divide-y divide-ardoise-100">
        <li v-for="entry in (data?.entries ?? []) as AuditEntry[]" :key="entry.id" class="px-5 py-3 text-sm">
          <p class="font-semibold text-ardoise-800">
            {{ actionLabels[entry.action] ?? entry.action }} — {{ entry.entityType }}{{ entry.entityId ? ` #${entry.entityId}` : '' }}
          </p>
          <p class="text-xs text-ardoise-500">
            {{ entry.actorRole }}<template v-if="entry.actorFirstName"> · {{ entry.actorFirstName }} {{ entry.actorLastName }}</template>
            · {{ formatDateTime(entry.createdAt) }}
            <template v-if="entry.patientId"> · patient #{{ entry.patientId }}</template>
          </p>
        </li>
        <li v-if="!data?.entries.length" class="px-5 py-8 text-center text-sm text-ardoise-500">Journal vide.</li>
      </ul>
    </UiCard>

    <UiCard v-else :padded="false">
      <ul class="divide-y divide-ardoise-100">
        <li v-for="entry in (data?.entries ?? []) as EmailEntry[]" :key="entry.id" class="px-5 py-3 text-sm">
          <div class="flex items-center justify-between gap-2">
            <p class="font-semibold text-ardoise-800">{{ entry.subject }}</p>
            <UiBadge :tone="entry.status === 'sent' ? 'ok' : entry.status === 'captured' ? 'neutral' : 'danger'">{{ entry.status }}</UiBadge>
          </div>
          <p class="text-xs text-ardoise-500">{{ entry.template }} → {{ entry.email }} · {{ formatDateTime(entry.createdAt) }}<template v-if="entry.error"> · {{ entry.error }}</template></p>
        </li>
        <li v-if="!data?.entries.length" class="px-5 py-8 text-center text-sm text-ardoise-500">Aucun envoi.</li>
      </ul>
    </UiCard>
  </div>
</template>
