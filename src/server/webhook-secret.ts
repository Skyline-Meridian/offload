import 'server-only'

import { timingSafeEqual } from 'node:crypto'

function same(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Checks the shared secret of an outside service. Three ways to send it, so each service can use what it supports:
 * the `x-webhook-secret` header, an `Authorization: Basic` header (any user name, the secret as the password; SMTP2GO
 * can put this in the webhook address as https://user:secret@host/path), or `?secret=` in the address.
 */
export function webhookSecretMatches(request: Request, expected: string | undefined): boolean {
  if (!expected) return false
  const header = request.headers.get('x-webhook-secret')
  if (header && same(header, expected)) return true
  const authorization = request.headers.get('authorization')
  if (authorization?.startsWith('Basic ')) {
    const decoded = Buffer.from(authorization.slice(6), 'base64').toString('utf8')
    const password = decoded.slice(decoded.indexOf(':') + 1)
    if (same(password, expected)) return true
  }
  const query = new URL(request.url).searchParams.get('secret')
  return query !== null && same(query, expected)
}
