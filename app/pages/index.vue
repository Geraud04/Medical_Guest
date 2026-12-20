<script setup lang="ts">
/** Accueil public — orientation immédiate vers la réservation, urgences visibles. */
useHead({
  title: 'Accueil',
  meta: [
    { name: 'description', content: 'Prenez rendez-vous avec un praticien en quelques minutes : choisissez la spécialité, le lieu et le créneau qui vous conviennent.' },
  ],
})

const steps = [
  { icon: '🔍', title: 'Choisissez votre praticien', text: 'Recherchez par spécialité, lieu ou nom, et consultez les horaires de chaque praticien.' },
  { icon: '⏰', title: 'Sélectionnez un créneau', text: 'Les disponibilités sont en temps réel. Le créneau réservé est immédiatement verrouillé pour vous.' },
  { icon: '✅', title: 'Recevez la confirmation', text: 'Un e-mail confirme votre rendez-vous. Vous êtes rappelé 24 heures avant la consultation.' },
]
</script>

<template>
  <div>
    <!-- Héro -->
    <section class="bg-gradient-to-b from-primaire-50 to-white">
      <div class="mx-auto max-w-6xl px-4 py-16 text-center md:py-24">
        <p class="sur-titre">Prise de rendez-vous médicale</p>
        <h1 class="mx-auto mt-3 max-w-2xl text-4xl font-bold leading-tight text-ardoise-900 md:text-5xl">
          Votre rendez-vous médical, réservé en quelques minutes
        </h1>
        <p class="mx-auto mt-4 max-w-xl text-lg text-ardoise-600">
          Choisissez un praticien, sélectionnez un créneau disponible et recevez votre confirmation — sans appel ni attente.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <UiButton to="/praticiens" size="lg">Trouver un praticien</UiButton>
          <UiButton to="/inscription" variant="outline" size="lg">Créer un compte</UiButton>
        </div>
        <p class="mt-6 text-sm text-ardoise-500">
          Urgence vitale ? Appelez immédiatement le <strong class="tnum text-erreur">112</strong>.
        </p>
      </div>
    </section>

    <!-- Étapes -->
    <section class="mx-auto max-w-6xl px-4 py-16">
      <div class="grid gap-6 md:grid-cols-3">
        <UiCard v-for="step in steps" :key="step.title" interactive>
          <div class="mb-3 text-3xl" aria-hidden="true">{{ step.icon }}</div>
          <h2 class="text-lg font-bold text-ardoise-900">{{ step.title }}</h2>
          <p class="mt-1 text-sm text-ardoise-600">{{ step.text }}</p>
        </UiCard>
      </div>
    </section>

    <!-- Assurance / transparence -->
    <section class="border-t border-ardoise-200 bg-white">
      <div class="mx-auto max-w-6xl px-4 py-14">
        <div class="grid gap-8 md:grid-cols-2">
          <div>
            <p class="sur-titre">Vos données, protégées</p>
            <h2 class="mt-2 text-2xl font-bold text-ardoise-900">Conformité RGPD</h2>
            <p class="mt-2 text-sm text-ardoise-600">
              Vos informations sont chiffrées, hébergées de manière sécurisée et jamais partagées.
              Vous pouvez exporter ou supprimer vos données à tout moment depuis votre profil.
            </p>
          </div>
          <div>
            <p class="sur-titre">Rappels et souplesse</p>
            <h2 class="mt-2 text-2xl font-bold text-ardoise-900">Un rendez-vous sans stress</h2>
            <p class="mt-2 text-sm text-ardoise-600">
              E-mail de confirmation immédiate, rappel la veille, annulation ou report en ligne
              jusqu'à 24 heures avant la consultation.
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
