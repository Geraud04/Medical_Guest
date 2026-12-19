<template>
  <main class="welcome">
    <NuxtRouteAnnouncer />
    <section>
      <p class="eyebrow">Projet Nuxt</p>
      <h1>Bienvenue sur Nuxt</h1>
      <p>Votre application est prête à être développée.</p>
      <a href="https://nuxt.com/docs" target="_blank" rel="noopener">Consulter la documentation</a>
    </section>
  </main>
</template>

<style scoped>
.welcome {
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #effaf5, #ffffff);
  color: #0f172a;
  font-family: Inter, system-ui, sans-serif;
}

section {
  max-width: 680px;
  padding: 48px;
  text-align: center;
}

.eyebrow {
  color: #00dc82;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

h1 {
  margin: 12px 0;
  font-size: clamp(2.5rem, 8vw, 5rem);
}

p {
  color: #475569;
  font-size: 1.125rem;
}

a {
  display: inline-block;
  margin-top: 20px;
  padding: 12px 18px;
  border-radius: 10px;
  background: #00dc82;
  color: #052e16;
  font-weight: 700;
  text-decoration: none;
}
</style>
