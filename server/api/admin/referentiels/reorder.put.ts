import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../../utils/parse'
import { requireAdmin } from '../../../utils/auth'
import { useDb } from '../../../database/connection'
import { appointmentReasons } from '../../../database/schema'
import { logAudit } from '../../../utils/audit'

/**
 * Réordonner les motifs de consultation (glisser-déposer de l'admin).
 * Reçoit la liste complète des ids dans le nouvel ordre.
 */
const bodySchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100),
})

export default defineEventHandler(async (event) => {
  const admin = await requireAdmin(event)
  const { ids } = await parseBody(event, bodySchema)
  const db = useDb()

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(appointmentReasons)
        .set({ sortOrder: index + 1 })
        .where(eq(appointmentReasons.id, id))
    }
  })

  await logAudit({
    actorUserId: admin.id,
    actorRole: 'ADMIN',
    action: 'update',
    entityType: 'appointment_reasons_order',
    detail: { count: ids.length },
  })

  return { ok: true }
})
