import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { parseBody } from '../../utils/parse'
import { requirePatient } from '../../utils/auth'
import { useDb } from '../../database/connection'
import { notificationPreferences } from '../../database/schema'

const bodySchema = z.object({
  remindersEnabled: z.boolean().optional(),
  cancellationsEnabled: z.boolean().optional(),
})

/** Préférences de notification — les confirmations restent toujours envoyées. */
export default defineEventHandler(async (event) => {
  const user = await requirePatient(event)
  const input = await parseBody(event, bodySchema)

  const db = useDb()
  await db
    .insert(notificationPreferences)
    .values({
      userId: user.id,
      remindersEnabled: input.remindersEnabled ?? true,
      cancellationsEnabled: input.cancellationsEnabled ?? true,
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        remindersEnabled: input.remindersEnabled ?? sql`excluded.reminders_enabled`,
        cancellationsEnabled: input.cancellationsEnabled ?? sql`excluded.cancellations_enabled`,
        updatedAt: new Date(),
      },
    })

  return { ok: true }
})
