<script setup lang="ts">
/** En-tête public : navigation (icônes Lucide), lien compte, urgence au pied de page. */
import { CalendarDays, LogIn, UserPlus, Plus } from 'lucide-vue-next'

const { user } = useAuth()
const mobileOpen = ref(false)

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/praticiens', label: 'Trouver un praticien' },
  { to: '/politique-confidentialite', label: 'Confidentialité' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-ardoise-200 bg-white/90 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
      <NuxtLink to="/" class="flex items-center gap-2.5" aria-label="Medical Guest — accueil">
        <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-primaire-800 text-white shadow-carte" aria-hidden="true">
          <Plus :size="20" :stroke-width="3" />
        </span>
        <span class="text-[15px] font-bold text-ardoise-900">Medical&nbsp;Guest</span>
      </NuxtLink>

      <nav class="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="rounded-lg px-3 py-2 text-sm font-semibold transition-colors"
          :class="$route.path === link.to ? 'bg-primaire-50 text-primaire-800' : 'text-ardoise-700 hover:bg-ardoise-100'"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="hidden items-center gap-2 md:flex">
        <template v-if="user">
          <UiButton to="/mes-rendez-vous" variant="ghost" size="sm">
            <CalendarDays :size="15" class="mr-1 inline" aria-hidden="true" /> Mes rendez-vous
          </UiButton>
          <UiButton to="/profil" variant="outline" size="sm">{{ user.firstName }}</UiButton>
        </template>
        <template v-else>
          <UiButton to="/connexion" variant="ghost" size="sm">
            <LogIn :size="15" class="mr-1 inline" aria-hidden="true" /> Connexion
          </UiButton>
          <UiButton to="/inscription" size="sm">
            <UserPlus :size="15" class="mr-1 inline" aria-hidden="true" /> Créer un compte
          </UiButton>
        </template>
      </div>

      <button type="button" class="rounded-lg p-2 text-ardoise-700 hover:bg-ardoise-100 md:hidden" :aria-expanded="mobileOpen" aria-label="Menu" @click="mobileOpen = !mobileOpen">
        ☰
      </button>
    </div>

    <!-- Menu mobile -->
    <div v-if="mobileOpen" class="border-t border-ardoise-200 bg-white px-4 py-3 md:hidden">
      <nav class="flex flex-col gap-1" aria-label="Navigation mobile">
        <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">
          {{ link.label }}
        </NuxtLink>
        <template v-if="user">
          <NuxtLink to="/mes-rendez-vous" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">Mes rendez-vous</NuxtLink>
          <NuxtLink to="/profil" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">Mon profil</NuxtLink>
        </template>
        <template v-else>
          <NuxtLink to="/connexion" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100" @click="mobileOpen = false">Connexion</NuxtLink>
          <NuxtLink to="/inscription" class="rounded-lg bg-primaire-800 px-3 py-2.5 text-sm font-semibold text-white hover:bg-primaire-900" @click="mobileOpen = false">Créer un compte</NuxtLink>
        </template>
      </nav>
    </div>
  </header>
</template>
