<script setup lang="ts">
/** État vide soigné (kit Plume) : icône Lucide + titre + texte + action optionnelle. */
import { CalendarDays, Inbox, SearchX, type LucideIcon } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  icon?: 'calendar' | 'inbox' | 'search'
}>(), { icon: 'inbox' })

const icons: Record<string, LucideIcon> = { calendar: CalendarDays, inbox: Inbox, search: SearchX }
const icon = computed(() => icons[props.icon] ?? Inbox)
</script>

<template>
  <div class="flex flex-col items-center gap-3 py-14 text-center">
    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-primaire-50 text-primaire-700" aria-hidden="true">
      <component :is="icon" :size="22" :stroke-width="2" />
    </div>
    <h3 class="text-base font-bold text-ardoise-900">{{ title }}</h3>
    <p v-if="description" class="max-w-md text-sm text-ardoise-600">{{ description }}</p>
    <div class="mt-2"><slot /></div>
  </div>
</template>
