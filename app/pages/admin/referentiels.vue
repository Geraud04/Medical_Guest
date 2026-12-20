<script setup lang="ts">
/** Référentiels (admin) : spécialités, lieux, motifs — motifs réordonnables au drag. */
import { VueDraggable } from 'vue-draggable-plus'
import { GripVertical } from 'lucide-vue-next'

useHead({ title: 'Référentiels' })
definePageMeta({ layout: 'espace' })

const toast = useToast()

interface RefRow { id: number; name?: string; label?: string; active: boolean; description?: string | null; address?: string | null; city?: string | null; durationMinutes?: number }

const { data, refresh } = await useFetch<{ specialties: RefRow[]; locations: RefRow[]; reasons: RefRow[] }>('/api/admin/referentiels')

const tab = ref<'specialties' | 'locations' | 'reasons'>('specialties')
const tabs = [
  { key: 'specialties', label: 'Spécialités' },
  { key: 'locations', label: 'Lieux' },
  { key: 'reasons', label: 'Motifs' },
] as const

const form = reactive({ name: '', description: '', address: '', city: '', durationMinutes: 30 })

function labelFor(row: RefRow, key: string): string {
  return key === 'reasons' ? row.label ?? '' : row.name ?? ''
}

/** Liste locale des motifs — source du VueDraggable (l'ordre est persisté à la fin du glisser). */
const motifList = computed({
  get: () => data.value?.reasons ?? [],
  set: (next: RefRow[]) => {
    if (data.value) data.value.reasons = next
  },
})

const savingOrder = ref(false)

async function persistOrder() {
  savingOrder.value = true
  try {
    await api('/api/admin/referentiels/reorder', { method: 'PUT', body: { ids: motifList.value.map((r) => r.id) } })
    toast.ok('Ordre enregistré')
    await refresh()
  } catch (e) {
    toast.danger('Ordre non enregistré', errorMessage(e))
    await refresh()
  } finally {
    savingOrder.value = false
  }
}

async function add() {
  try {
    const type = tab.value === 'specialties' ? 'specialite' : tab.value === 'locations' ? 'lieu' : 'motif'
    const body: Record<string, unknown> =
      type === 'specialite'
        ? { type, name: form.name, description: form.description || undefined }
        : type === 'lieu'
          ? { type, name: form.name, address: form.address || undefined, city: form.city || undefined }
          : { type, label: form.name, durationMinutes: form.durationMinutes }
    await api('/api/admin/referentiels', { method: 'POST', body })
    toast.ok('Ajouté')
    form.name = ''
    form.description = ''
    form.address = ''
    form.city = ''
    await refresh()
  } catch (e) {
    toast.danger('Ajout impossible', errorMessage(e))
  }
}

async function toggle(row: RefRow) {
  const type = tab.value === 'specialties' ? 'specialite' : tab.value === 'locations' ? 'lieu' : 'motif'
  try {
    await api(`/api/admin/referentiels?type=${type}&id=${row.id}`, { method: 'PATCH', body: { active: !row.active } })
    await refresh()
  } catch (e) {
    toast.danger('Action impossible', errorMessage(e))
  }
}
</script>

<template>
  <div>
    <UiPageHeader eyebrow="Administration" title="Référentiels" description="Spécialités, lieux et motifs de consultation proposés à la réservation." />

    <div class="mb-4 flex gap-2" role="tablist" aria-label="Référentiels">
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        role="tab"
        :aria-selected="tab === t.key"
        class="rounded-lg px-4 py-2 text-sm font-semibold"
        :class="tab === t.key ? 'bg-primaire-800 text-white' : 'border border-ardoise-200 bg-panel text-ardoise-700'"
        @click="tab = t.key"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="grid gap-6 lg:grid-cols-[1fr_320px]">
      <UiCard :padded="false">
        <!-- Motifs : liste réordonnable au glisser-déposer -->
        <VueDraggable
          v-if="tab === 'reasons'"
          v-model="motifList"
          tag="ul"
          handle=".grip-handle"
          ghost-class="dnd-ghost"
          drag-class="dnd-drag"
          :animation="180"
          class="divide-y divide-[rgba(94,190,220,0.1)]"
          @end="persistOrder"
        >
          <li v-for="row in motifList" :key="row.id" class="flex items-center justify-between gap-3 px-3 py-3">
            <div class="flex min-w-0 items-center gap-2">
              <button type="button" class="grip-handle cursor-grab rounded p-1 text-[var(--muted)] hover:text-[var(--accent)]" aria-label="Réordonner le motif">
                <GripVertical :size="15" aria-hidden="true" />
              </button>
              <div class="min-w-0">
                <p class="truncate font-semibold text-[var(--text)]" :class="!row.active && 'text-[var(--muted)] line-through'">{{ labelFor(row, tab) }}</p>
                <p v-if="row.durationMinutes" class="text-xs text-[var(--muted)]">{{ row.durationMinutes }} minutes</p>
              </div>
            </div>
            <UiButton size="sm" :variant="row.active ? 'outline' : 'secondary'" @click="toggle(row)">
              {{ row.active ? 'Désactiver' : 'Activer' }}
            </UiButton>
          </li>
          <li v-if="!motifList.length" class="px-5 py-8 text-center text-sm text-[var(--muted)]">Aucun motif. Ajoutez le premier ci-contre.</li>
        </VueDraggable>

        <ul v-else class="divide-y divide-[rgba(94,190,220,0.1)]">
          <li v-for="row in data?.[tab] ?? []" :key="row.id" class="flex items-center justify-between gap-3 px-5 py-3">
            <div class="min-w-0">
              <p class="font-semibold text-[var(--text)]" :class="!row.active && 'text-[var(--muted)] line-through'">{{ labelFor(row, tab) }}</p>
              <p v-if="tab === 'locations' && row.city" class="text-xs text-[var(--muted)]">{{ row.address ? `${row.address} — ` : '' }}{{ row.city }}</p>
            </div>
            <UiButton size="sm" :variant="row.active ? 'outline' : 'secondary'" @click="toggle(row)">
              {{ row.active ? 'Désactiver' : 'Activer' }}
            </UiButton>
          </li>
          <li v-if="!data?.[tab]?.length" class="px-5 py-8 text-center text-sm text-[var(--muted)]">Aucun élément. Ajoutez le premier ci-contre.</li>
        </ul>
        <p v-if="tab === 'reasons'" class="border-t border-[rgba(94,190,220,0.1)] px-5 py-2.5 font-mono text-[11px] text-[var(--muted)]">
          <span v-if="savingOrder">enregistrement de l'ordre…</span>
          <span v-else>// glissez les motifs par la poignée pour définir l'ordre d'affichage</span>
        </p>
      </UiCard>

      <UiCard class="h-fit">
        <p class="sur-titre mb-3">Ajouter</p>
        <form class="flex flex-col gap-3" @submit.prevent="add">
          <UiInput v-model="form.name" :label="tab === 'reasons' ? 'Libellé du motif' : 'Nom'" required />
          <UiInput v-if="tab === 'specialties'" v-model="form.description" label="Description (optionnel)" />
          <template v-if="tab === 'locations'">
            <UiInput v-model="form.address" label="Adresse" />
            <UiInput v-model="form.city" label="Ville" />
          </template>
          <UiInput v-if="tab === 'reasons'" v-model.number="form.durationMinutes" label="Durée (minutes)" type="number" min="5" max="240" />
          <UiButton type="submit">Ajouter</UiButton>
        </form>
      </UiCard>
    </div>
  </div>
</template>
