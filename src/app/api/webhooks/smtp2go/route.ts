import { connection } from 'next/server'

import { runAsSystem } from '@/server/context'
import { env } from '@/server/env'
import { errorInfo, log } from '@/server/log'
import { handleSmtp2goEvent } from '@/server/services/webhooks/email-events'
import { webhookSecretMatches } from '@/server/webhook-secret'

/** SMTP2GO delivery events. The secret is part of the address, as the design asks (01 section 13). */
export async function POST(request: Request): Promise<Response> {
  await connection()
  if (!webhookSecretMatches(request, env.SMTP2GO_WEBHOOK_SECRET)) return new Response(null, { status: 401 })
  try {
    const payload: unknown = await request.json()
    await runAsSystem('webhook:smtp2go', () => handleSmtp2goEvent(payload))
    return new Response(null, { status: 204 })
  } catch (error) {
    log.error('smtp2go webhook failed', errorInfo(error))
    // A bad body is not retried; a failure on our side is, so SMTP2GO sends it again.
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 500 })
  }
}
