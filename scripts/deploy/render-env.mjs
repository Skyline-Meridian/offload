// Builds the production settings file (.env.prod) from the GitHub environment `production`.
// The deploy workflow runs it on the runner, with every name below in the step's `env:` taken from `secrets.*` or
// `vars.*`, and copies the result to the VM:   node scripts/deploy/render-env.mjs <output file>
// Only the names listed here are written. IMAGE_TAG is not written: remote-deploy.sh keeps and sets it.
// To add a setting: add its name here and to the `env:` of the "Write the settings file" step in
// .github/workflows/deploy-production.yml, add it to .env.example, and set it in the GitHub environment (a secret if
// it is a credential, otherwise a variable). The values are never printed.
import { writeFileSync } from 'node:fs'

const out = process.argv[2]
if (!out) {
  console.error('usage: render-env.mjs <output file>')
  process.exit(1)
}

/** Names the app and compose.prod.yaml read. `true` = must be set; the deploy stops without it. */
const SETTINGS = {
  // App
  APP_URL: true,
  LOG_LEVEL: false,
  REALTIME_PORT: false,
  NEXT_PUBLIC_REALTIME_URL: true,
  // Database (the four DATABASE_URL* values are derived below)
  POSTGRES_PASSWORD: true,
  DB_OWNER_PASSWORD: true,
  DB_APP_PASSWORD: true,
  DB_REALTIME_PASSWORD: true,
  DB_RETENTION_PASSWORD: true,
  // Our own secrets
  BETTER_AUTH_SECRET: true,
  JOB_SECRET: true,
  // Storage and backups
  GCP_PROJECT_ID: true,
  STORAGE_DRIVER: true,
  GCS_UPLOADS_BUCKET: true,
  GCS_USER_CONTENT_BUCKET: true,
  BACKUP_BUCKET: true,
  // Email
  EMAIL_DRIVER: true,
  OUTBOUND_MODE: true,
  OUTBOUND_REDIRECT_EMAIL: false,
  EMAIL_FROM_ADDRESS: false,
  EMAIL_FROM_NAME: false,
  SMTP2GO_API_KEY: false,
  EMAIL_TEST_TEMPLATE_ID: false,
  SMTP2GO_WEBHOOK_SECRET: false,
  // Stripe
  STRIPE_SECRET_KEY: false,
  STRIPE_WEBHOOK_SECRET: false,
  STRIPE_PORTAL_CONFIGURATION_ID: false,
  // Google
  RECAPTCHA_SECRET_KEY: false,
  NEXT_PUBLIC_RECAPTCHA_SITE_KEY: false,
  NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY: false,
  NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID: false,
  GOOGLE_PLACES_SERVER_KEY: false,
  // Newsletter
  KIT_API_KEY: false,
  KIT_WEBHOOK_SECRET: false,
  KIT_TAG_ID: false,
  KIT_GUEST_TAG_ID: false,
  KIT_FORM_ID: false,
  // Error tracking (deferred)
  NEXT_PUBLIC_GLITCHTIP_DSN: false,
  GLITCHTIP_DSN: false,
  ERRORS_DOMAIN: false,
  GLITCHTIP_DB_PASSWORD: false,
  GLITCHTIP_SECRET_KEY: false,
}

const values = process.env

const missing = Object.keys(SETTINGS).filter((name) => SETTINGS[name] && !String(values[name] ?? '').trim())
if (missing.length) {
  console.error(`Missing in the GitHub environment: ${missing.join(', ')}`)
  process.exit(1)
}

const text = (name) => String(values[name] ?? '').trim()
const url = (role, password) => `postgresql://${role}:${text(password)}@db:5432/offload`

const entries = Object.keys(SETTINGS).map((name) => [name, text(name)])
entries.push(
  ['DATABASE_URL', url('offload_app', 'DB_APP_PASSWORD')],
  ['DATABASE_URL_OWNER', url('offload_owner', 'DB_OWNER_PASSWORD')],
  ['DATABASE_URL_REALTIME', url('offload_realtime', 'DB_REALTIME_PASSWORD')],
  ['DATABASE_URL_RETENTION', url('offload_retention', 'DB_RETENTION_PASSWORD')],
)

// Docker Compose reads the file as a dotenv file: $ starts a variable, # a comment. Anything outside the safe set is
// single-quoted, which Compose takes literally.
function encode(name, value) {
  if (/[\r\n]/.test(value)) throw new Error(`${name} contains a line break`)
  if (/^[A-Za-z0-9_@%+=:,./-]*$/.test(value)) return value
  if (value.includes("'")) throw new Error(`${name} contains a single quote and other special characters`)
  return `'${value}'`
}

try {
  const lines = ['# Written by the deploy workflow from the GitHub environment `production`. Do not edit here.']
  for (const [name, value] of entries) lines.push(`${name}=${encode(name, value)}`)
  writeFileSync(out, `${lines.join('\n')}\n`, { mode: 0o600 })
  console.log(`wrote ${entries.length} settings`)
} catch (error) {
  console.error(error instanceof Error ? error.message : 'could not write the file')
  process.exit(1)
}
