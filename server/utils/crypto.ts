import { createHash, createHmac, randomBytes, createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto'
import { createError } from 'h3'

/**
 * Primitives cryptographiques (patterns Carrelfolio).
 * Toute clé est dérivée de NUXT_SESSION_PASSWORD (32 caractères minimum, refus sinon).
 */

export function sessionSecret(): string {
  const secret = process.env.NUXT_SESSION_PASSWORD || ''
  if (secret.length < 32) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Secret de session non configuré ou trop court (32 caractères minimum requis).',
    })
  }
  return secret
}

/** Clé de chiffrement AES-256 dérivée du secret de session. */
function aesKey(): Buffer {
  return createHash('sha256').update(sessionSecret()).digest()
}

/** HMAC-SHA256 — hachage d'IP (aucune adresse brute en base) et de signatures. */
export function hmac(value: string): string {
  return createHmac('sha256', sessionSecret()).update(value).digest('hex')
}

/** Jeton aléatoire URL-safe. */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url')
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** Comparaison à temps constant (longueur vérifiée d'abord). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ab.length !== bb.length || ab.length === 0) return false
  return timingSafeEqual(ab, bb)
}

/** Chiffrement AES-256-GCM au repos — format `iv.tag.ciphertext` en base64url. */
export function encryptAtRest(plain: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', aesKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64url'), tag.toString('base64url'), encrypted.toString('base64url')].join('.')
}

export function decryptAtRest(payload: string): string {
  const [ivPart, tagPart, dataPart] = payload.split('.')
  if (!ivPart || !tagPart || !dataPart) throw new Error('Payload chiffré invalide')
  const decipher = createDecipheriv('aes-256-gcm', aesKey(), Buffer.from(ivPart, 'base64url'))
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()]).toString('utf8')
}

/** Adresse IP du client (derrnière étape proxy fiable). */
export function requestIp(event: { node: { req: { headers: Record<string, string | string[] | undefined>; socket?: { remoteAddress?: string } } } }): string {
  const forwarded = event.node.req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]!.trim()
  }
  return event.node.req.socket?.remoteAddress || 'unknown'
}

/** IP hachée (HMAC) — à utiliser partout où une IP doit être stockée. */
export function requestIpHash(event: Parameters<typeof requestIp>[0]): string {
  return hmac(requestIp(event))
}
