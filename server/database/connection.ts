import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

let sqlClient: postgres.Sql | null = null
let database: ReturnType<typeof createDb> | null = null

function createDb() {
  const url = process.env.DATABASE_URL || ''
  if (!url) {
    throw createError({ statusCode: 503, statusMessage: 'Base de données non configurée.' })
  }
  // Paramètres éprouvés pour Neon (pattern Carrelfolio) :
  // TLS sur les hébergeurs distants (désactivé en local), pool borné,
  // prepare désactivé (compatibilité pooler Neon).
  const isLocal = /@localhost|@127\.0\.0\.1|sslmode=disable/.test(url)
  sqlClient = postgres(url, {
    ssl: isLocal ? false : 'require',
    max: 5,
    connect_timeout: 10,
    idle_timeout: 20,
    prepare: false,
  })
  return drizzle(sqlClient, { schema })
}

/** Instance unique par process (lazy, compatible Nitro/Vercel). */
export function useDb() {
  if (!database) database = createDb()
  return database
}

export { schema }
