import { getAuthUser, destroySession } from '../../utils/auth'
import { logAudit } from '../../utils/audit'

/** Déconnexion — suppression de la session en base (révocation immédiate). */
export default defineEventHandler(async (event) => {
  const user = await getAuthUser(event)
  await destroySession(event)
  if (user) {
    await logAudit({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'logout',
      entityType: 'user',
      entityId: user.id,
    })
  }
  return { ok: true }
})
