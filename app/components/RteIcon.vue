<script setup lang="ts">
/**
 * RteIcon — pont local entre les noms `i-lucide-*` de l'éditeur riche
 * (héritage du composant Otaku Club) et les composants lucide-vue-next.
 * Tout est local : aucune dépendance à un CDN d'icônes.
 */
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Code, Eraser, Heading2, Heading3, Heading4,
  Highlighter, Image as ImageIcon, Italic, Link, Link2Off, List, ListOrdered, Minus, Palette, Quote,
  Redo2, Scan, SquareCode, Strikethrough, Underline, Undo2, type LucideIcon,
} from 'lucide-vue-next'
import { computed, type Component } from 'vue'

const props = defineProps<{ name: string; class?: string }>()

const map: Record<string, LucideIcon> = {
  'i-lucide-align-center': AlignCenter,
  'i-lucide-align-justify': AlignJustify,
  'i-lucide-align-left': AlignLeft,
  'i-lucide-align-right': AlignRight,
  'i-lucide-bold': Bold,
  'i-lucide-code': Code,
  'i-lucide-eraser': Eraser,
  'i-lucide-heading-2': Heading2,
  'i-lucide-heading-3': Heading3,
  'i-lucide-heading-4': Heading4,
  'i-lucide-highlighter': Highlighter,
  'i-lucide-image': ImageIcon,
  'i-lucide-italic': Italic,
  'i-lucide-link': Link,
  'i-lucide-unlink': Link2Off,
  'i-lucide-list': List,
  'i-lucide-list-ordered': ListOrdered,
  'i-lucide-minus': Minus,
  'i-lucide-palette': Palette,
  'i-lucide-quote': Quote,
  'i-lucide-redo-2': Redo2,
  'i-lucide-scan': Scan,
  'i-lucide-square-code': SquareCode,
  'i-lucide-strikethrough': Strikethrough,
  'i-lucide-underline': Underline,
  'i-lucide-undo-2': Undo2,
}

const component = computed<Component>(() => map[props.name] ?? Minus)
</script>

<template>
  <component :is="component" :class="props.class" aria-hidden="true" />
</template>
