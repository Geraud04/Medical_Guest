<script setup lang="ts">
/**
 * Racine — effets globaux transposés de Carrelfolio :
 * - barre de progression de scroll (--scroll-progress)
 * - spotlight + tilt des cartes au curseur (--pointer-x/y, --tilt-x/y)
 * - reveal au scroll (IntersectionObserver, stagger, one-shot)
 * - thème sombre/clair par cookie (posé avant rendu, zéro flash)
 * Tout est désactivé en prefers-reduced-motion et sur écran tactile.
 */
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'

const route = useRoute()

// --- thème (cookie 1 an, appliqué avant le premier rendu via useHead)
const themeCookie = useCookie<'dark' | 'light'>('mg-theme', { maxAge: 60 * 60 * 24 * 365, default: () => 'dark' })
useHead({
  htmlAttrs: { 'data-theme': themeCookie },
})

function toggleTheme() {
  themeCookie.value = themeCookie.value === 'dark' ? 'light' : 'dark'
}

// --- barre de progression de scroll
function updateScrollProgress() {
  const doc = document.documentElement
  const max = doc.scrollHeight - window.innerHeight
  const progress = max > 0 ? window.scrollY / max : 0
  doc.style.setProperty('--scroll-progress', progress.toFixed(4))
}

// --- spotlight + tilt (rAF-throttlé, ignoré au toucher / reduced-motion)
let pointerFrame = 0
let pendingPointer: { target: Element; clientX: number; clientY: number } | undefined

function updateCardSpotlight(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !(event.target instanceof Element)) return
  pendingPointer = { target: event.target, clientX: event.clientX, clientY: event.clientY }
  if (pointerFrame) return
  pointerFrame = window.requestAnimationFrame(() => {
    pointerFrame = 0
    const pointer = pendingPointer
    pendingPointer = undefined
    if (!pointer) return
    const card = pointer.target.closest<HTMLElement>('.spot')
    if (!card) return
    const bounds = card.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const x = (pointer.clientX - bounds.left) / bounds.width
    const y = (pointer.clientY - bounds.top) / bounds.height
    card.style.setProperty('--pointer-x', `${(x * 100).toFixed(1)}%`)
    card.style.setProperty('--pointer-y', `${(y * 100).toFixed(1)}%`)
    card.style.setProperty('--tilt-x', `${((x - 0.5) * 8).toFixed(2)}deg`)
    card.style.setProperty('--tilt-y', `${((0.5 - y) * 6).toFixed(2)}deg`)
  })
}

// --- reveal au scroll (one-shot, stagger par frère)
let revealObserver: IntersectionObserver | null = null

async function observePageContent() {
  await nextTick()
  revealObserver?.disconnect()
  const targets = document.querySelectorAll<HTMLElement>('.site-shell main .scroll-reveal')
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-visible'))
    return
  }
  revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.remove('is-pending')
      entry.target.classList.add('is-visible')
      observer.unobserve(entry.target)
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' })

  const siblingIndexes = new Map<Element, number>()
  targets.forEach((target) => {
    target.classList.remove('is-pending', 'is-visible')
    target.classList.add('scroll-reveal')
    const parent = target.parentElement
    if (parent) {
      const siblingIndex = siblingIndexes.get(parent) ?? 0
      target.style.setProperty('--reveal-delay', `${Math.min(siblingIndex, 5) * 90}ms`)
      siblingIndexes.set(parent, siblingIndex + 1)
    }
    if (target.getBoundingClientRect().top >= window.innerHeight) target.classList.add('is-pending')
    else target.classList.add('is-visible')
    revealObserver?.observe(target)
  })
}

onMounted(() => {
  document.addEventListener('pointermove', updateCardSpotlight, { passive: true })
  window.addEventListener('scroll', updateScrollProgress, { passive: true })
  window.addEventListener('resize', updateScrollProgress, { passive: true })
  updateScrollProgress()
  observePageContent()
})

watch(() => route.path, () => {
  updateScrollProgress()
  observePageContent()
})

onBeforeUnmount(() => {
  document.removeEventListener('pointermove', updateCardSpotlight)
  window.removeEventListener('scroll', updateScrollProgress)
  window.removeEventListener('resize', updateScrollProgress)
  revealObserver?.disconnect()
})
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <div class="site-scroll-progress" aria-hidden="true" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <UiToastHost />
  </div>
</template>
