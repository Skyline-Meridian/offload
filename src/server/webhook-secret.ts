import 'server-only'

import { timingSafeEqual } from 'node:crypto'

/** Checks the shared secret an outside service sends in the address (`?secret=`) or in the `x-webhook-secret` header. */
export function webhookSecretMatches(request: Request, expected: string | undefined): boolean {
  if (!expected) return false
  const url = new URL(request.url)
  const given = Buffer.from(url.searchParams.get('secret') ?? request.headers.get('x-webhook-secret') ?? '')
  const wanted = Buffer.from(expected)
  return given.length === wanted.length && timingSafeEqual(given, wanted)
}
