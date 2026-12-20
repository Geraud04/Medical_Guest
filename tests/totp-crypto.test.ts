import { describe, it, expect, beforeAll } from 'vitest'
import { generateTotpSecret, verifyTotp, totpUri, hotpRef } from '../server/utils/totp'
import { encryptAtRest, decryptAtRest, sha256Hex, safeEqual, hmac } from '../server/utils/crypto'

/**
 * Tests TOTP (RFC 6238) et primitives crypto.
 * NUXT_SESSION_PASSWORD est fixé avant tout appel (les fonctions l'exigent).
 */

beforeAll(() => {
  process.env.NUXT_SESSION_PASSWORD = 'secret-de-test-tres-long-pour-vitest-1234567890'
})

describe('TOTP', () => {
  it('génère un secret base32 de 32 caractères', () => {
    const secret = generateTotpSecret()
    expect(secret).toMatch(/^[A-Z2-7]{32}$/)
  })

  it('accepte le code TOTP courant et la fenêtre ±1', () => {
    const secret = generateTotpSecret()
    const counter = Math.floor(Date.now() / 1000 / 30)
    // on calcule le code attendu pour le pas courant via une fonction publique de référence
    const code = hotpRef(secret, counter)
    expect(verifyTotp(secret, code)).toBe(true)
    // pas précédent toléré
    const prevCode = hotpRef(secret, counter - 1)
    expect(verifyTotp(secret, prevCode)).toBe(true)
    // code arbitraire refusé
    expect(verifyTotp(secret, '000000')).toBe(false)
    expect(verifyTotp(secret, 'abc')).toBe(false)
  })

  it('produit une URI otpauth valide', () => {
    const uri = totpUri('ABC234DEF', 'user@example.com')
    expect(uri).toContain('otpauth://totp/')
    expect(uri).toContain('secret=ABC234DEF')
    expect(uri).toContain('issuer=')
  })
})

describe('crypto', () => {
  it('chiffre et déchiffre (AES-256-GCM)', () => {
    const original = 'JBSWY3DPEHPK3PXP'
    const encrypted = encryptAtRest(original)
    expect(encrypted).not.toContain(original)
    expect(encrypted.split('.')).toHaveLength(3)
    expect(decryptAtRest(encrypted)).toBe(original)
  })

  it('produit des chiffrements différents à chaque appel (IV aléatoire)', () => {
    expect(encryptAtRest('même-texte')).not.toBe(encryptAtRest('même-texte'))
  })

  it('hache en sha256 de façon déterministe', () => {
    expect(sha256Hex('abc')).toBe(sha256Hex('abc'))
    expect(sha256Hex('abc')).toHaveLength(64)
  })

  it('comparaison sûre : égal stricte, refuse longueurs différentes', () => {
    expect(safeEqual('abc123', 'abc123')).toBe(true)
    expect(safeEqual('abc123', 'abc124')).toBe(false)
    expect(safeEqual('abc', 'abcdef')).toBe(false)
    expect(safeEqual('', '')).toBe(false)
  })

  it('HMAC d’IP déterministe et dépendant du secret', () => {
    expect(hmac('1.2.3.4')).toBe(hmac('1.2.3.4'))
    expect(hmac('1.2.3.4')).not.toBe(hmac('5.6.7.8'))
  })
})
