import type { Config } from 'tailwindcss'
import defaultTheme from 'tailwindcss/defaultTheme'

/**
 * Palette Tailwind mappée sur les variables CSS du design system
 * (architecture Carrelfolio). Les échelles gardent leur sémantique d'usage
 * (ardoise.900 = texte principal, ardoise.50 = surface de fond) mais
 * suivent le thème sombre/clair automatiquement.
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
        ardoise: {
          50: 'var(--bg)',
          100: 'color-mix(in srgb, var(--bg) 78%, var(--panel))',
          200: 'var(--line-soft)',
          300: 'var(--line)',
          400: 'var(--muted)',
          500: 'var(--muted)',
          600: 'var(--muted)',
          700: 'var(--muted)',
          800: 'var(--text)',
          900: 'var(--text)',
        },
        primaire: {
          50: 'rgba(31, 216, 200, 0.08)',
          100: 'rgba(31, 216, 200, 0.14)',
          200: 'var(--line)',
          300: 'var(--line)',
          400: 'var(--accent-soft)',
          500: 'var(--accent-soft)',
          600: 'var(--accent)',
          700: 'var(--accent)',
          800: 'var(--accent)',
          900: 'var(--accent)',
        },
        accent: {
          50: 'rgba(91, 140, 255, 0.1)',
          100: 'rgba(91, 140, 255, 0.16)',
          200: 'var(--line-second)',
          300: 'var(--line-second)',
          400: 'var(--second)',
          500: 'var(--second)',
          600: 'var(--second)',
          700: 'var(--second)',
          800: 'var(--second)',
          900: 'var(--second)',
        },
        panel: 'var(--panel)',
        succes: 'var(--green)',
        attention: 'var(--warn)',
        erreur: 'var(--danger)',
        info: 'var(--second)',
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
        mono: ['SFMono-Regular', 'Consolas', 'monospace'],
      },
      boxShadow: {
        carte: 'var(--shadow)',
        'carte-hover': '0 24px 56px rgba(0, 0, 0, 0.34), 0 0 32px rgba(31, 216, 200, 0.14)',
      },
      borderRadius: {
        carte: '12px',
      },
    },
  },
  plugins: [],
}
