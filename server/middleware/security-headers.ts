import { defineEventHandler, setResponseHeaders, getRequestURL } from 'h3'

/**
 * En-têtes HTTP de sécurité sur TOUTES les réponses (gap corrigé par rapport à
 * Carrelfolio : ce projet n'en avait aucun).
 * - CSP stricte : scripts et styles self+inline (hydratation Nuxt/Vue), iframes
 *   limitées au fournisseur de visioconférence.
 * - HSTS en production, nosniff, Referrer-Policy, Permissions-Policy ciblée
 *   (caméra/micro réservées à l'app pour la téléconsultation), frame-ancestors none.
 */
const JITSI_ORIGIN = new URL(process.env.NUXT_PUBLIC_JITSI_URL || 'https://meet.jit.si').origin

export default defineEventHandler((event) => {
  const isProd = process.env.NODE_ENV === 'production'
  const headers: Record<string, string> = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': `camera=(self "${JITSI_ORIGIN}"), microphone=(self "${JITSI_ORIGIN}"), geolocation=(), payment=(self)`,
    'x-frame-options': 'DENY',
    'content-security-policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      `frame-src ${JITSI_ORIGIN}`,
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
    ].join('; '),
  }
  if (isProd) {
    headers['strict-transport-security'] = 'max-age=31536000; includeSubDomains'
  }
  setResponseHeaders(event, headers)
})
