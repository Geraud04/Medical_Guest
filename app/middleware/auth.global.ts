import type { UserRole } from '~/server/database/schema'

/**
 * Garde de navigation par rôle (client) — le serveur reste l'autorité absolue :
 * chaque API re-vérifie la session et le rôle (defense in depth).
 */

const ROLE_RULES: { prefix: string; roles: UserRole[] }[] = [
  { prefix: '/mes-rendez-vous', roles: ['PATIENT', 'PERSONNEL', 'ADMIN', 'MEDECIN'] },
  { prefix: '/profil', roles: ['PATIENT', 'MEDECIN', 'PERSONNEL', 'ADMIN'] },
  { prefix: '/agenda', roles: ['MEDECIN'] },
  { prefix: '/horaires', roles: ['MEDECIN'] },
  // le praticien est propriétaire de son outil : accès complet à la vue de gestion
  { prefix: '/admin', roles: ['MEDECIN', 'PERSONNEL', 'ADMIN'] },
]

export default defineNuxtRouteMiddleware((to) => {
  const { user, loaded } = useAuth()
  const rule = ROLE_RULES.find((r) => to.path === r.prefix || to.path.startsWith(`${r.prefix}/`))
  if (!rule) return

  // état pas encore chargé (SSR) : on laisse passer, le re-render client corrigera
  if (!loaded.value) return

  if (!user.value) {
    return navigateTo(`/connexion?redirect=${encodeURIComponent(to.fullPath)}`)
  }
  if (!rule.roles.includes(user.value.role)) {
    return navigateTo('/acces-refuse')
  }
})
