<script setup lang="ts">
// Racine : les layouts gèrent le shell. Le toast host est global.
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <UiToastHost />
  </div>
</template>
