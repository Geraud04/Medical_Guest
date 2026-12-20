export type ThemeName = 'dark' | 'light'

/** Thème sombre/clair partagé (cookie 1 an) — l'attribut html[data-theme] est réactif. */
export function useTheme() {
  const theme = useCookie<ThemeName>('mg-theme', {
    maxAge: 60 * 60 * 24 * 365,
    default: () => 'dark',
  })

  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  return { theme, toggle }
}
