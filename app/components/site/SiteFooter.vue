<script setup lang="ts">
/** Pied de page — mentions, urgences, RGPD. */
import { Plus } from 'lucide-vue-next'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="relative z-[1] mt-10 border-t border-[rgba(43,117,181,0.25)] px-4 py-8">
    <div class="shell-container flex flex-col justify-between gap-6 font-mono text-[11px] text-[var(--muted)] md:flex-row">
      <div class="flex items-center gap-2">
        <span class="brand-mark" style="width: 24px; height: 24px" aria-hidden="true"><Plus :size="14" :stroke-width="3" /></span>
        <span>© {{ year }} Medical Guest — cabinet du Dr Kponou</span>
      </div>
      <nav class="flex flex-wrap gap-5" aria-label="Liens légaux">
        <NuxtLink to="/le-cabinet" class="hover:text-[var(--accent)]">Le cabinet</NuxtLink>
        <NuxtLink to="/mentions-legales" class="hover:text-[var(--accent)]">Mentions légales</NuxtLink>
        <NuxtLink to="/politique-confidentialite" class="hover:text-[var(--accent)]">Confidentialité</NuxtLink>
      </nav>
      <p>
        Urgences : <span class="tnum font-bold text-[var(--danger)]">112</span> ou SAMU
      </p>
    </div>
  </footer>
</template>
