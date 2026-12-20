import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * TOTP RFC 6238 sans dépendance (technique Carrelfolio, utilitaire testé).
 * Secrets stockés chiffrés au repos (AES-256-GCM) via server/utils/crypto.ts.
 */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function generateTotpSecret(): string {
  const bytes = randomBytes(20)
  let bits = ''
  for (const byte of bytes) bits += byte.toString(2).padStart(8, '0')
  let output = ''
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    output += BASE32_ALPHABET[Number.parseInt(bits.slice(i, i + 5), 2)]
  }
  return output
}

function base32Decode(secret: string): Buffer {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = ''
  for (const char of clean) {
    const index = BASE32_ALPHABET.indexOf(char)
    if (index === -1) continue
    bits += index.toString(2).padStart(5, '0')
  }
  const bytes: number[] = []
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(Number.parseInt(bits.slice(i, i + 8), 2))
  }
  return Buffer.from(bytes)
}

function hotp(secret: string, counter: number): string {
  const key = base32Decode(secret)
  const buffer = Buffer.alloc(8)
  buffer.writeBigUInt64BE(BigInt(counter))
  const digest = createHmac('sha1', key).update(buffer).digest()
  const offset = digest[digest.length - 1]! & 0x0f
  const code = ((digest[offset]! & 0x7f) << 24)
    | ((digest[offset + 1]! & 0xff) << 16)
    | ((digest[offset + 2]! & 0xff) << 8)
    | (digest[offset + 3]! & 0xff)
  return (code % 1_000_000).toString().padStart(6, '0')
}

/** Vérifie un code TOTP avec fenêtre ±1 pas (30 s) — comparaison à temps constant. */
export function verifyTotp(secret: string, code: string, at: Date = new Date()): boolean {
  const clean = code.replace(/\D/g, '')
  if (clean.length !== 6) return false
  const counter = Math.floor(at.getTime() / 1000 / 30)
  const candidates = [counter - 1, counter, counter + 1]
  return candidates.some((c) => {
    const expected = Buffer.from(hotp(secret, c))
    const provided = Buffer.from(clean)
    return expected.length === provided.length && timingSafeEqual(expected, provided)
  })
}

/** URI otpauth:// pour le QR code (l'app d'authentification du personnel). */
export function totpUri(secret: string, email: string, issuer = 'Medical Guest'): string {
  const label = encodeURIComponent(`${issuer}:${email}`)
  const params = new URLSearchParams({ secret, issuer, algorithm: 'SHA1', digits: '6', period: '30' })
  return `otpauth://totp/${label}?${params.toString()}`
}

/** Code HOTP pour un compteur donné — exposé pour les tests (vecteurs RFC 6238). */
export function hotpRef(secret: string, counter: number): string {
  return hotp(secret, counter)
}
