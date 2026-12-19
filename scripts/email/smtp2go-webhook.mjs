// Makes sure SMTP2GO reports bounces and spam complaints to the site: a webhook for <site>/api/webhooks/smtp2go with the
// shared secret as the Basic password (the app accepts any user name). Safe to run again.
// Usage: node scripts/email/smtp2go-webhook.mjs https://offloadagency.com [--env-file .env.prod] [--replace]
import fs from 'node:fs'

const args = process.argv.slice(2)
const site = args[0]
const envFile = args.includes('--env-file') ? args[args.indexOf('--env-file') + 1] : '.env.prod'
if (!site || !/^https:\/\/[a-z0-9.-]+$/.test(site)) throw new Error('Usage: smtp2go-webhook.mjs https://site')

const read = (name) => {
  const line = fs
    .readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`))
  return line
    ?.slice(name.length + 1)
    .trim()
    .replace(/^["']|["']$/g, '')
}
const key = read('SMTP2GO_API_KEY')
const secret = read('SMTP2GO_WEBHOOK_SECRET')
if (!key || !secret) throw new Error('SMTP2GO_API_KEY and SMTP2GO_WEBHOOK_SECRET are needed in the env file')

async function call(endpoint, body) {
  const response = await fetch(`https://api.smtp2go.com/v3/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Smtp2go-Api-Key': key },
    body: JSON.stringify(body),
  })
  return { ok: response.ok, status: response.status, json: await response.json().catch(() => null) }
}

const url = `${site}/api/webhooks/smtp2go`
const list = await call('webhook/view', {})
if (!list.ok) throw new Error(`webhook/view failed: ${list.status} ${JSON.stringify(list.json?.data ?? list.json)}`)
const existing = list.json?.data?.webhooks ?? list.json?.data ?? []
console.log(`webhooks in the account: ${Array.isArray(existing) ? existing.length : 'unknown'}`)
for (const w of Array.isArray(existing) ? existing : [])
  console.log(`  ${w.url ?? '(no url)'} | events: ${(w.events ?? []).join(',')}`)
if (Array.isArray(existing) && existing.some((w) => w.url === url)) {
  console.log('A webhook for this address already exists; nothing added.')
  process.exit(0)
}

const payload = {
  url,
  events: ['bounce', 'spam'],
  output_format: 'json',
  auth_header_type: 'basic',
  auth_header_value: Buffer.from(`smtp2go:${secret}`).toString('base64'),
}

// The free SMTP2GO plan allows one webhook. With --replace, the existing one is pointed at this site instead.
if (args.includes('--replace') && Array.isArray(existing) && existing.length === 1) {
  const id = existing[0].id ?? existing[0].webhook_id ?? existing[0].webhookId
  if (!id) throw new Error(`no id field in the webhook; fields: ${Object.keys(existing[0]).join(', ')}`)
  const edited = await call('webhook/edit', { id, ...payload })
  if (!edited.ok)
    throw new Error(`webhook/edit failed: ${edited.status} ${JSON.stringify(edited.json?.data ?? edited.json)}`)
  console.log(`the existing webhook now points to ${url}`)
  process.exit(0)
}

const added = await call('webhook/add', payload)
if (!added.ok) throw new Error(`webhook/add failed: ${added.status} ${JSON.stringify(added.json?.data ?? added.json)}`)
console.log(`webhook added for ${url} (bounce, spam; JSON; Basic auth)`)
