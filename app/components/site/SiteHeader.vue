<script setup lang="ts">
/** En-tête public : navigation, appel d'urgence toujours visible, lien compte. */
const { user } = useAuth()
const mobileOpen = ref(false)

const links = [
  { to: '/', label: 'Accueil' },
  { to: '/praticiens', label: 'Trouver un praticien' },
  { to: '/mentions-legales', label: 'Informations légales' },
]
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-ardoise-200 bg-white/90 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
      <NuxtLink to="/" class="flex items-center gap-2 font-bold text-primaire-800" aria-label="Medical Guest — accueil">
        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-primaire-800 text-white" aria-hidden="true">+</span>
        <span>Medical&nbsp;Guest</span>
      </NuxtLink>

      <nav class="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
        <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="rounded-lg px-3 py-2 text-sm font-semibold text-ardoise-700 hover:bg-ardoise-100">
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="hidden items-center gap-2 md:flex">
        <template v-if="user">
          <UiButton to="/mes-rendez-vous" variant="ghost" size="sm">Mes rendez-vous</UiButton>
          <UiButton to="/profil" variant="outline" size="sm">{{ user.firstName }}</UiButton>
        </template>
        <template v-else>
          <UiButton to="/connexion" variant="ghost" size="sm">Connexion</UiButton>
          <UiButton to="/inscription" size="sm">Créer un compte</UiButton>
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
          <NuxtLink to="/inscription" class="rounded-lg px-3 py-2.5 text-sm font-semibold text-white bg-primaire-800 hover:bg-primaire-900" @click="mobileOpen = false">Créer un compte</NuxtLink>
        </template>
      </nav>
    </div>
  </header>
</template>
