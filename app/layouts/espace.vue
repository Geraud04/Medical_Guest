<script setup lang="ts">
/** Shell de l'espace connecté : sidebar selon rôle (icônes Lucide) + topbar + menu mobile. */
import { CalendarDays, CalendarRange, Clock, ClipboardList, User, LayoutDashboard, Users, Settings, ScrollText, LogOut, Plus } from 'lucide-vue-next'
import type { Component } from 'vue'

const { user: u, logout } = useAuth()
const route = useRoute()

interface NavItem { to: string; label: string; icon: Component }

const navByRole: Record<string, NavItem[]> = {
  PATIENT: [
    { to: '/mes-rendez-vous', label: 'Mes rendez-vous', icon: CalendarDays },
    { to: '/profil', label: 'Mon profil', icon: User },
  ],
  MEDECIN: [
    { to: '/agenda', label: 'Mon agenda', icon: CalendarDays },
    { to: '/horaires', label: 'Mes horaires', icon: Clock },
    { to: '/admin/rendez-vous', label: 'Tous les RDV', icon: ClipboardList },
    { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/admin/referentiels', label: 'Référentiels', icon: Settings },
    { to: '/admin/journaux', label: 'Journaux', icon: ScrollText },
    { to: '/profil', label: 'Mon profil', icon: User },
  ],
  PERSONNEL: [
    { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: CalendarDays },
    { to: '/admin/utilisateurs', label: 'Patients & comptes', icon: Users },
  ],
  ADMIN: [
    { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/admin/rendez-vous', label: 'Rendez-vous', icon: CalendarDays },
    { to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users },
    { to: '/admin/referentiels', label: 'Référentiels', icon: Settings },
    { to: '/admin/journaux', label: 'Journaux', icon: ScrollText },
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
    <aside class="hidden w-64 shrink-0 flex-col border-r border-ardoise-200 bg-white md:flex">
      <NuxtLink to="/" class="flex items-center gap-2.5 border-b border-ardoise-100 px-5 py-5">
        <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-primaire-800 text-white shadow-carte" aria-hidden="true">
          <Plus :size="20" :stroke-width="3" />
        </span>
        <span class="text-[15px] font-bold leading-tight text-ardoise-900">Medical&nbsp;Guest<br><span class="text-[11px] font-semibold text-accent-600">{{ roleLabels[u?.role ?? ''] }}</span></span>
      </NuxtLink>
      <nav class="flex-1 space-y-0.5 px-3 py-4" aria-label="Espace connecté">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors"
          :class="route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to)) ? 'bg-primaire-800 text-white shadow-carte' : 'text-ardoise-700 hover:bg-ardoise-100'"
        >
          <component :is="item.icon" :size="17" :stroke-width="2.25" aria-hidden="true" />
          {{ item.label }}
        </NuxtLink>
      </nav>
      <div class="border-t border-ardoise-100 px-4 py-4">
        <div class="flex items-center gap-2.5">
          <UiAvatar v-if="u" :first-name="u.firstName" :last-name="u.lastName" size="sm" />
          <div class="min-w-0">
            <p v-if="u" class="truncate text-sm font-semibold text-ardoise-800">{{ u.firstName }} {{ u.lastName }}</p>
            <p class="text-[11px] text-ardoise-500">{{ roleLabels[u?.role ?? ''] }}</p>
          </div>
        </div>
        <button type="button" class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-ardoise-200 px-3 py-2 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="logout()">
          <LogOut :size="15" aria-hidden="true" />
          Se déconnecter
        </button>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Topbar mobile -->
      <header class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-ardoise-200 bg-white px-4 md:hidden">
        <NuxtLink to="/" class="flex items-center gap-2 font-bold text-primaire-800" aria-label="Accueil">
          <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-primaire-800 text-white" aria-hidden="true"><Plus :size="16" :stroke-width="3" /></span>
          Medical Guest
        </NuxtLink>
        <button type="button" class="rounded-lg p-2 text-ardoise-700 hover:bg-ardoise-100" :aria-expanded="mobileOpen" aria-label="Menu" @click="mobileOpen = !mobileOpen">☰</button>
      </header>
      <div v-if="mobileOpen" class="border-b border-ardoise-200 bg-white px-4 py-3 md:hidden">
        <nav class="flex flex-col gap-1">
          <NuxtLink v-for="item in nav" :key="item.to" :to="item.to" class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">
            <component :is="item.icon" :size="16" aria-hidden="true" />
            {{ item.label }}
          </NuxtLink>
          <button type="button" class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="logout()">
            <LogOut :size="16" aria-hidden="true" />
            Se déconnecter
          </button>
        </nav>
      </div>

      <main class="flex-1 p-4 md:p-8">
        <div class="mx-auto max-w-6xl">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
