<template>
  <div class="site-shell flex min-h-screen flex-col">
    <div class="public-ambient-backdrop" aria-hidden="true" />
    <SiteHeader />
    <main class="relative z-[1] flex-1">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
