import { connection } from 'next/server'

import { runAsSystem } from '@/server/context'
import { env } from '@/server/env'
import { errorInfo, log } from '@/server/log'
import { handleKitActivate, handleKitUnsubscribe } from '@/server/services/webhooks/email-events'
import { webhookSecretMatches } from '@/server/webhook-secret'

/**
 * Kit events. `?event=activate` is a "subscriber activated" event (someone confirmed a subscription in Kit); every
 * other call is a "subscriber unsubscribed" event, so the newsletter choice on the account follows what the person
 * did in Kit.
 */
export async function POST(request: Request): Promise<Response> {
  await connection()
  if (!webhookSecretMatches(request, env.KIT_WEBHOOK_SECRET)) return new Response(null, { status: 401 })
  const activate = new URL(request.url).searchParams.get('event') === 'activate'
  try {
    const payload: unknown = await request.json()
    await runAsSystem('webhook:kit', () => (activate ? handleKitActivate(payload) : handleKitUnsubscribe(payload)))
    return new Response(null, { status: 204 })
  } catch (error) {
    log.error('kit webhook failed', errorInfo(error))
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 500 })
  }
}
