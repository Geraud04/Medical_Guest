import { readBody, createError, getQuery, type H3Event } from 'h3'
import type { ZodType, z } from 'zod'
import { zodMessage } from './validation'

/**
 * Lecture + validation d'un body avec zod.
 * En cas d'échec : 400 avec message FR (jamais l'erreur brute de zod).
 */
export async function parseBody<S extends ZodType>(event: H3Event, schema: S): Promise<z.output<S>> {
  const raw = await readBody(event).catch(() => null)
  if (!raw || typeof raw !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'Corps de requête invalide.' })
  }
  const result = schema.safeParse(raw)
  if (!result.success) {
    throw createError({ statusCode: 400, statusMessage: zodMessage(result.error) })
  }
  return result.data
}

/** Variante pour les query params. */
export function parseQuery<S extends ZodType>(event: H3Event, schema: S): z.output<S> {
  const result = schema.safeParse(getQuery(event))
  if (!result.success) {
    throw createError({ statusCode: 400, statusMessage: zodMessage(result.error) })
  }
  return result.data
}
