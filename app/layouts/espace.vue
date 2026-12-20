<script setup lang="ts">
/** Shell de l'espace connecté : sidebar selon rôle + topbar + barre mobile. */
const { user: u, logout } = useAuth()
const route = useRoute()

interface NavItem { to: string; label: string; icon: string }

const navByRole: Record<string, NavItem[]> = {
  PATIENT: [
    { to: '/mes-rendez-vous', label: 'Mes rendez-vous', icon: '🗓️' },
    { to: '/profil', label: 'Mon profil', icon: '👤' },
  ],
  MEDECIN: [
    { to: '/agenda', label: 'Mon agenda', icon: '🗓️' },
    { to: '/horaires', label: 'Mes horaires', icon: '⏰' },
    { to: '/mes-rendez-vous', label: 'Tous mes RDV', icon: '📋' },
    { to: '/profil', label: 'Mon profil', icon: '👤' },
  ],
  PERSONNEL: [
    { to: '/admin', label: 'Tableau de bord', icon: '📊' },
    { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: '🗓️' },
    { to: '/admin/utilisateurs', label: 'Patients & comptes', icon: '👥' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Tableau de bord', icon: '📊' },
    { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: '🗓️' },
    { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: '👥' },
    { to: '/admin/referentiels', label: 'Référentiels', icon: '⚙️' },
    { to: '/admin/journaux', label: 'Journaux', icon: '📜' },
  ],
}

const nav = computed(() => navByRole[u.value?.role ?? 'PATIENT'] ?? [])
const mobileOpen = ref(false)

const roleLabels: Record<string, string> = {
  PATIENT: 'Espace patient',
  MEDECIN: 'Espace praticien',
  PERSONNEL: 'Secrétariat',
  ADMIN: 'Administration',
}
</script>

<template>
  <div class="flex min-h-screen bg-ardoise-50">
    <!-- Sidebar desktop -->
    <aside class="hidden w-60 shrink-0 flex-col border-r border-ardoise-200 bg-white md:flex">
      <NuxtLink to="/" class="flex items-center gap-2 border-b border-ardoise-100 px-5 py-5 font-bold text-primaire-800">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-primaire-800 text-white" aria-hidden="true">+</span>
        Medical&nbsp;Guest
      </NuxtLink>
      <nav class="flex-1 space-y-1 px-3 py-4" aria-label="Espace connecté">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors"
          :class="route.path.startsWith(item.to) ? 'bg-primaire-50 text-primaire-800' : 'text-ardoise-700 hover:bg-ardoise-100'"
        >
          <span aria-hidden="true">{{ item.icon }}</span>
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="border-t border-ardoise-100 px-4 py-4">
        <p class="text-xs font-bold uppercase tracking-wide text-ardoise-500">{{ roleLabels[u?.role ?? ''] }}</p>
        <p v-if="u" class="mt-1 text-sm font-semibold text-ardoise-800">{{ u.firstName }} {{ u.lastName }}</p>
        <button type="button" class="mt-3 w-full rounded-lg border border-ardoise-200 px-3 py-2 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="logout()">
          Se déconnecter
        </button>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Topbar mobile -->
      <header class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-ardoise-200 bg-white px-4 md:hidden">
        <NuxtLink to="/" class="font-bold text-primaire-800" aria-label="Accueil">Medical Guest</NuxtLink>
        <button type="button" class="rounded-lg p-2 text-ardoise-700 hover:bg-ardoise-100" :aria-expanded="mobileOpen" aria-label="Menu" @click="mobileOpen = !mobileOpen">☰</button>
      </header>
      <div v-if="mobileOpen" class="border-b border-ardoise-200 bg-white px-4 py-3 md:hidden">
        <nav class="flex flex-col gap-1">
          <NuxtLink v-for="item in nav" :key="item.to" :to="item.to" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">
            {{ item.icon }} {{ item.label }}
          </NuxtLink>
          <button type="button" class="rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="logout()">Se déconnecter</button>
        </nav>
      </div>

      <main class="flex-1 p-4 md:p-8">
        <div class="mx-auto max-w-5xl">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
