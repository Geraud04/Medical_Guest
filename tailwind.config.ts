import type { Config } from 'tailwindcss'
import defaultTheme from 'tailwindcss/defaultTheme'

/**
 * Charte médicale (cahier des charges §9) — grammaire du design system Plume
 * d'Ombres (eyebrow/surface/ornament/tnum, échelles nommées) adaptée à un thème
 * clair professionnel : bleu médical profond, accent teal, fond neutre.
 */
export default <Partial<Config>>{
  content: [
    './app/components/**/*.{vue,js,ts}',
    './app/layouts/**/*.vue',
    './app/pages/**/*.vue',
    './app/app.vue',
    './app/error.vue',
  ],
  theme: {
    extend: {
      colors: {
        // bleu médical primaire
        primaire: {
          50: '#f0f7fb',
          100: '#dceef7',
          200: '#bcdff0',
          300: '#8cc6e2',
          400: '#56a5cd',
          500: '#3587b4',
          600: '#256d97',
          700: '#1e597d',
          800: '#16608A',
          900: '#123f59',
        },
        // accent teal
        accent: {
          50: '#eefaf9',
          100: '#d5f2ef',
          200: '#ade5e0',
          300: '#79d1ca',
          400: '#45b5ad',
          500: '#2aa7a0',
          600: '#21887f',
          700: '#1e6c66',
          800: '#1c5752',
          900: '#1a4844',
        },
        // surfaces et textes ardoise
        ardoise: {
          50: '#f7fafc',
          100: '#f0f4f8',
          200: '#d9e2ec',
          300: '#bcccdc',
          400: '#9fb3c8',
          500: '#829ab1',
          600: '#627d98',
          700: '#486581',
          800: '#334e68',
          900: '#102a43',
        },
        succes: '#2f9e6e',
        attention: '#d9862f',
        erreur: '#c9403a',
        info: '#3b82c4',
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
        display: ['Inter', ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        carte: '0 1px 2px rgb(16 42 67 / 0.06), 0 1px 3px rgb(16 42 67 / 0.09)',
        'carte-hover': '0 4px 12px rgb(16 42 67 / 0.12)',
        pop: '0 8px 24px rgb(16 42 67 / 0.16)',
      },
      borderRadius: {
        carte: '12px',
      },
    },
  },
  plugins: [],
}
