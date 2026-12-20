// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss'],

  css: ['~/assets/css/main.css'],

  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
    configPath: 'tailwind.config.ts',
  },

  runtimeConfig: {
    // Secrets serveur uniquement — jamais exposés au navigateur.
    databaseUrl: process.env.DATABASE_URL || '',
    sessionPassword: process.env.NUXT_SESSION_PASSWORD || '',
    brevoApiKey: process.env.BREVO_API_KEY || '',
    fedapaySecretKey: process.env.FEDAPAY_SECRET_KEY || '',
    fedapayWebhookSecret: process.env.FEDAPAY_WEBHOOK_SECRET || '',
    cronSecret: process.env.CRON_SECRET || '',
    public: {
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3000',
      jitsiUrl: process.env.NUXT_PUBLIC_JITSI_URL || 'https://meet.jit.si',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s — Medical Guest',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#16608A' },
        { name: 'description', content: 'Plateforme de prise de rendez-vous médicaux : praticiens, créneaux temps réel, téléconsultation et suivi patient.' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap' },
      ],
    },
  },

  typescript: { strict: true },

  nitro: {
    // Sur Vercel, le preset est détecté automatiquement.
    compressPublicAssets: true,
  },
})
