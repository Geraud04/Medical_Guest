import { and, asc, eq } from 'drizzle-orm'
import { useDb } from '../database/connection'
import { specialties } from '../database/schema'

/** Liste publique des spécialités actives (filtres de recherche). */
export default defineEventHandler(async () => {
  const db = useDb()
  const rows = await db
    .select({ id: specialties.id, name: specialties.name })
    .from(specialties)
    .where(eq(specialties.active, true))
    .orderBy(asc(specialties.name))
  return { specialties: rows }
})
