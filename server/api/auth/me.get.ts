import { getAuthUser } from '../../utils/auth'

/** Profil courant (session active) — null si déconnecté. */
export default defineEventHandler(async (event) => {
  const user = await getAuthUser(event)
  if (!user) return { user: null }
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      totpEnabled: user.totpEnabled,
    },
  }
})
