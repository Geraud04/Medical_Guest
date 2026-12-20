<script setup lang="ts">
/** Topbar publique — marque + navigation + bascule de thème + espace patient. */
import { Plus, Moon, Sun, LogIn, UserPlus, CalendarDays } from 'lucide-vue-next'

const { user } = useAuth()
const { theme, toggle } = useTheme()
const mobileOpen = ref(false)

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/le-cabinet', label: 'Le cabinet' },
  { to: '/politique-confidentialite', label: 'Confidentialité' },
]
</script>

<template>
  <header class="topbar">
    <NuxtLink to="/" class="brand" aria-label="Medical Guest — accueil">
      <span class="brand-mark" aria-hidden="true"><Plus :size="18" :stroke-width="3" /></span>
      Medical&nbsp;Guest
    </NuxtLink>

    <nav class="nav-links" aria-label="Navigation principale">
      <NuxtLink v-for="link in links" :key="link.to" :to="link.to" :class="{ active: $route.path === link.to }">
        {{ link.label }}
      </NuxtLink>
    </nav>

    <div class="hidden items-center gap-2 md:flex">
      <button type="button" class="theme-toggle" :aria-label="theme === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'" @click="toggle">
        <Sun v-if="theme === 'dark'" :size="16" />
        <Moon v-else :size="16" />
      </button>
      <template v-if="user">
        <NuxtLink to="/mes-rendez-vous" class="button secondary" style="min-height: 38px; padding: 0 14px;">
          <CalendarDays :size="15" aria-hidden="true" /> Mes rendez-vous
        </NuxtLink>
      </template>
      <template v-else>
        <NuxtLink to="/connexion" class="button ghost" style="min-height: 38px; padding: 0 14px;">
          <LogIn :size="15" aria-hidden="true" /> Connexion
        </NuxtLink>
        <NuxtLink to="/inscription" class="button" style="min-height: 38px; padding: 0 14px;">
          <UserPlus :size="15" aria-hidden="true" /> Créer un compte
        </NuxtLink>
      </template>
    </div>

    <div class="flex items-center gap-1 md:hidden">
      <button type="button" class="theme-toggle" aria-label="Changer de thème" @click="toggle">
        <Sun v-if="theme === 'dark'" :size="15" />
        <Moon v-else :size="15" />
      </button>
      <button type="button" class="rounded-lg p-2 text-[var(--muted)] hover:bg-white/5" :aria-expanded="mobileOpen" aria-label="Menu" @click="mobileOpen = !mobileOpen">☰</button>
    </div>

    <!-- Menu mobile -->
    <div v-if="mobileOpen" class="absolute inset-x-0 top-full border-b border-[var(--line-soft)] bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] px-5 py-4 backdrop-blur-xl md:hidden">
      <nav class="flex flex-col gap-1" aria-label="Navigation mobile">
        <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-white/5" @click="mobileOpen = false">
          {{ link.label }}
        </NuxtLink>
        <template v-if="user">
          <NuxtLink to="/mes-rendez-vous" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-white/5" @click="mobileOpen = false">Mes rendez-vous</NuxtLink>
          <NuxtLink to="/profil" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-white/5" @click="mobileOpen = false">Mon profil</NuxtLink>
        </template>
        <template v-else>
          <NuxtLink to="/connexion" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-white/5" @click="mobileOpen = false">Connexion</NuxtLink>
          <NuxtLink to="/inscription" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-white/5" @click="mobileOpen = false">Créer un compte</NuxtLink>
        </template>
        <NuxtLink to="/prendre-rendez-vous" class="button mt-2" @click="mobileOpen = false">Prendre rendez-vous</NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.theme-toggle {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line-soft);
  border-radius: 9px;
  background: color-mix(in srgb, var(--bg) 42%, transparent);
  color: var(--accent);
  cursor: pointer;
  transition: color 180ms ease, background-color 180ms ease, border-color 180ms ease, transform 180ms ease;
}
.theme-toggle:hover {
  transform: translateY(-1px);
  border-color: var(--accent);
  background: rgba(31, 216, 200, 0.12);
}
</style>
