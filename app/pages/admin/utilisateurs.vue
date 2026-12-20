<script setup lang="ts">
/** Utilisateurs — recherche, désactivation, création de comptes internes (admin). */
useHead({ title: 'Utilisateurs' })
definePageMeta({ layout: 'espace' })

const toastUi = useToast()

const { user: me } = useAuth()
const isAdmin = computed(() => me.value?.role === 'ADMIN')

const q = ref('')
const role = ref('')
const page = ref(1)

const query = computed(() => {
  const params = new URLSearchParams({ page: String(page.value), taille: '20' })
  if (q.value.trim()) params.set('q', q.value.trim())
  if (role.value) params.set('role', role.value)
  return params.toString()
})

interface UserRow {
  id: number
  email: string
  role: string
  firstName: string
  lastName: string
  status: string
  emailVerified: boolean
  lastLoginAt: string | null
}

const { data, refresh, status: loading } = await useFetch<{ users: UserRow[]; total: number }>(
  () => `/api/admin/users?${query.value}`,
  { watch: [query] },
)
const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / 20)))

async function toggleStatus(row: UserRow) {
  try {
    await api(`/api/admin/users?id=${row.id}`, { method: 'PATCH', body: { status: row.status === 'active' ? 'disabled' : 'active' } })
    toastUi.ok(row.status === 'active' ? 'Compte désactivé' : 'Compte réactivé')
    await refresh()
  } catch (e) {
    toastUi.danger('Action impossible', errorMessage(e))
  }
}

// création de comptes internes
const showCreate = ref(false)
const createForm = reactive({ email: '', password: '', firstName: '', lastName: '', role: 'MEDECIN', specialtyId: '' })
const creating = ref(false)

async function create() {
  creating.value = true
  try {
    await api('/api/admin/users', {
      method: 'POST',
      body: {
        email: createForm.email,
        password: createForm.password,
        firstName: createForm.firstName,
        lastName: createForm.lastName,
        role: createForm.role,
        specialtyId: createForm.specialtyId ? Number(createForm.specialtyId) : undefined,
      },
    })
    toastUi.ok('Compte créé', 'Transmettez les identifiants de manière sécurisée.')
    showCreate.value = false
    Object.assign(createForm, { email: '', password: '', firstName: '', lastName: '', specialtyId: '' })
    await refresh()
  } catch (e) {
    toastUi.danger('Création impossible', errorMessage(e))
  } finally {
    creating.value = false
  }
}

const roleLabels: Record<string, string> = { PATIENT: 'Patient', MEDECIN: 'Médecin', PERSONNEL: 'Personnel', ADMIN: 'Admin' }
</script>

<template>
  <div>
    <UiPageHeader eyebrow="Administration" title="Utilisateurs" description="Patients, praticiens et personnel.">
      <template #actions>
        <UiButton v-if="isAdmin" @click="showCreate = true">Créer un compte interne</UiButton>
      </template>
    </UiPageHeader>

    <form class="mb-4 flex flex-col gap-3 sm:flex-row" @submit.prevent="page = 1">
      <div class="flex-1">
        <label for="q-user" class="sr-only">Rechercher</label>
        <input id="q-user" v-model="q" type="search" placeholder="Nom ou e-mail…" class="w-full rounded-lg border border-ardoise-300 bg-white px-4 py-2.5">
      </div>
      <select v-model="role" class="rounded-lg border border-ardoise-300 bg-white px-3 py-2.5" aria-label="Rôle" @change="page = 1">
        <option value="">Tous les rôles</option>
        <option value="PATIENT">Patients</option>
        <option value="MEDECIN">Médecins</option>
        <option value="PERSONNEL">Personnel</option>
        <option value="ADMIN">Admins</option>
      </select>
      <UiButton type="submit">Rechercher</UiButton>
    </form>

    <p v-if="loading === 'pending'" class="squelette h-24" role="status">Chargement…</p>

    <UiEmpty v-else-if="!data?.users.length" title="Aucun utilisateur trouvé" />

    <div v-else class="overflow-x-auto">
      <table class="w-full min-w-[720px] text-sm">
        <thead>
          <tr class="border-b border-ardoise-200 text-left text-xs uppercase tracking-wide text-ardoise-500">
            <th class="py-2 pr-3">Utilisateur</th>
            <th class="py-2 pr-3">Rôle</th>
            <th class="py-2 pr-3">Statut</th>
            <th class="py-2 pr-3">Dernière connexion</th>
            <th v-if="isAdmin" class="py-2 pr-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-ardoise-100">
          <tr v-for="row in data.users" :key="row.id">
            <td class="py-3 pr-3">
              <p class="font-semibold text-ardoise-800">{{ row.firstName }} {{ row.lastName }}</p>
              <p class="text-xs text-ardoise-500">{{ row.email }}</p>
            </td>
            <td class="py-3 pr-3">{{ roleLabels[row.role] ?? row.role }}</td>
            <td class="py-3 pr-3">
              <UiBadge :tone="row.status === 'active' ? 'ok' : 'danger'">{{ row.status === 'active' ? 'Actif' : 'Désactivé' }}</UiBadge>
            </td>
            <td class="py-3 pr-3 text-ardoise-600">{{ row.lastLoginAt ? formatShortDate(row.lastLoginAt) : 'Jamais' }}</td>
            <td v-if="isAdmin" class="py-3 pr-3">
              <UiButton v-if="row.id !== me?.id" size="sm" :variant="row.status === 'active' ? 'danger' : 'outline'" @click="toggleStatus(row)">
                {{ row.status === 'active' ? 'Désactiver' : 'Réactiver' }}
              </UiButton>
            </td>
          </tr>
        </tbody>
      </table>

      <nav v-if="totalPages > 1" class="mt-4 flex items-center justify-center gap-2" aria-label="Pagination">
        <UiButton variant="outline" size="sm" :disabled="page <= 1" @click="page--">Précédent</UiButton>
        <span class="tnum text-sm text-ardoise-600">Page {{ page }} / {{ totalPages }}</span>
        <UiButton variant="outline" size="sm" :disabled="page >= totalPages" @click="page++">Suivant</UiButton>
      </nav>
    </div>

    <UiModal :open="showCreate" title="Créer un compte interne" @close="showCreate = false">
      <form class="flex flex-col gap-4" @submit.prevent="create">
        <div class="grid gap-4 sm:grid-cols-2">
          <UiInput v-model="createForm.firstName" label="Prénom" required />
          <UiInput v-model="createForm.lastName" label="Nom" required />
        </div>
        <UiInput v-model="createForm.email" label="Adresse électronique" type="email" required />
        <UiInput v-model="createForm.password" label="Mot de passe provisoire" type="password" required hint="12 caractères minimum — à changer à la première connexion." />
        <UiSelect v-model="createForm.role" label="Rôle" :options="[{ value: 'MEDECIN', label: 'Médecin' }, { value: 'PERSONNEL', label: 'Personnel' }]" />
        <p v-if="createForm.role === 'MEDECIN'" class="text-xs text-ardoise-500">La spécialité et le lieu se règlent dans les référentiels après création.</p>
        <div class="flex justify-end gap-2">
          <UiButton variant="ghost" type="button" @click="showCreate = false">Annuler</UiButton>
          <UiButton type="submit" :loading="creating">Créer</UiButton>
        </div>
      </form>
    </UiModal>
  </div>
</template>
