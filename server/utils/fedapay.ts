import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Client FedaPay minimal (API v1) — paiements de consultation.
 * Montants : le champ `amountCents` de notre base stocke l'unité mineure.
 * Pour le XOF (sans décimale), unité mineure = unité majeure : on envoie tel quel.
 */

const API_BASES = {
  live: 'https://api.fedapay.com/v1',
  sandbox: 'https://sandbox-api.fedapay.com/v1',
} as const

export function fedapayMode(): 'live' | 'sandbox' {
  return process.env.FEDAPAY_MODE === 'live' ? 'live' : 'sandbox'
}

export function isFedapayConfigured(): boolean {
  return Boolean(process.env.FEDAPAY_SECRET_KEY)
}

export interface CheckoutSession {
  /** URL de paiement hébergée FedaPay */
  url: string
  /** référence de la transaction FedaPay */
  transactionRef: string
}

export interface CreatePaymentInput {
  amountCents: number
  currency: string
  description: string
  customerEmail: string
  customerFirstName: string
  customerLastName: string
  callbackUrl: string
}

/** Crée une transaction FedaPay et renvoie le lien de paiement hébergé. */
export async function createCheckoutSession(input: CreatePaymentInput): Promise<CheckoutSession> {
  const secret = process.env.FEDAPAY_SECRET_KEY
  if (!secret) throw new Error('FEDAPAY_SECRET_KEY non configuré')

  const base = API_BASES[fedapayMode()]
  const auth = { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' }

  const txResponse = await fetch(`${base}/transactions`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({
      description: input.description.slice(0, 200),
      amount: input.amountCents,
      currency: { iso: input.currency },
      callback_url: input.callbackUrl,
      custom_metadata: { source: 'medical-guest' },
    }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!txResponse.ok) {
    const body = await txResponse.text().catch(() => '')
    throw new Error(`FedaPay transaction ${txResponse.status}: ${body.slice(0, 200)}`)
  }
  const txJson = (await txResponse.json()) as { 'v1/transaction': { id: number } }
  const transactionId = txJson['v1/transaction']?.id
  if (!transactionId) throw new Error('FedaPay : identifiant de transaction manquant')

  const tokenResponse = await fetch(`${base}/transactions/${transactionId}/token`, {
    method: 'POST',
    headers: auth,
    body: '{}',
    signal: AbortSignal.timeout(15_000),
  })
  if (!tokenResponse.ok) {
    throw new Error(`FedaPay token ${tokenResponse.status}`)
  }
  const tokenJson = (await tokenResponse.json()) as { token: string; url: string }

  return { url: tokenJson.url, transactionRef: String(transactionId) }
}

/** Statut FedaPay → statut interne. */
export function mapFedapayStatus(status: string | undefined): 'paid' | 'pending' | 'failed' | null {
  switch (status) {
    case 'approved':
    case 'paid':
      return 'paid'
    case 'pending':
    case 'waiting':
      return 'pending'
    case 'declined':
    case 'canceled':
    case 'refunded':
      return 'failed'
    default:
      return null
  }
}

/**
 * Vérifie la signature du webhook FedaPay.
 * Format d'en-tête (Verify-Signature) : `t=<timestamp>,v1=<hmac_sha256(t.payload)>`.
 * On accepte aussi une signature hexadécimale brute (versions antérieures).
 * Fenêtre de tolérance : 5 minutes (anti-rejeu).
 */
export function verifyFedapaySignature(rawBody: string, header: string | undefined, secret: string): boolean {
  if (!header || !secret) return false

  const raw = Buffer.from(rawBody, 'utf8')

  const match = /t=(\d+),v1=([a-f0-9]+)/i.exec(header)
  if (match) {
    const timestamp = match[1]!
    const signature = match[2]!
    const age = Math.abs(Date.now() / 1000 - Number.parseInt(timestamp, 10))
    if (age > 300) return false
    const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')
    const a = Buffer.from(expected)
    const b = Buffer.from(signature)
    return a.length === b.length && timingSafeEqual(a, b)
  }

  // signature brute
  const expectedRaw = createHmac('sha256', secret).update(raw).digest('hex')
  const a = Buffer.from(expectedRaw)
  const b = Buffer.from(header.trim())
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Réconciliation : interroge FedaPay pour le statut réel d'une transaction. */
export async function fetchTransactionStatus(transactionRef: string): Promise<string | null> {
  const secret = process.env.FEDAPAY_SECRET_KEY
  if (!secret) return null
  const base = API_BASES[fedapayMode()]
  const response = await fetch(`${base}/transactions/${transactionRef}`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) return null
  const json = (await response.json()) as { 'v1/transaction'?: { status?: string } }
  return json['v1/transaction']?.status ?? null
}
