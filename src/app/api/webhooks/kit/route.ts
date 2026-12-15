import { connection } from 'next/server'

import { runAsSystem } from '@/server/context'
import { env } from '@/server/env'
import { errorInfo, log } from '@/server/log'
import { handleKitUnsubscribe } from '@/server/services/webhooks/email-events'
import { webhookSecretMatches } from '@/server/webhook-secret'

/** Kit "subscriber unsubscribed" events, so the newsletter choice on the account follows what the person did in Kit. */
export async function POST(request: Request): Promise<Response> {
  await connection()
  if (!webhookSecretMatches(request, env.KIT_WEBHOOK_SECRET)) return new Response(null, { status: 401 })
  try {
    const payload: unknown = await request.json()
    await runAsSystem('webhook:kit', () => handleKitUnsubscribe(payload))
    return new Response(null, { status: 204 })
  } catch (error) {
    log.error('kit webhook failed', errorInfo(error))
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 500 })
  }
}
