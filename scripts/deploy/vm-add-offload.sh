#!/bin/bash
# Adds Offload to the shared VM (sportlyn-vm), after Sportlyn's scripts/deploy/vm-bootstrap.sh has set the VM up
# (data disk, swap, Docker, the `deploy` user). Safe to run again: every step checks first.
#   gcloud compute scp scripts/deploy/vm-add-offload.sh sportlyn-vm:/tmp/ --zone=europe-west2-b
#   gcloud compute ssh sportlyn-vm --zone=europe-west2-b --command "sudo bash /tmp/vm-add-offload.sh"
#
# - Creates /opt/offload for the deploy user.
# - Creates a second SSH key for the Offload workflow (the private half goes into the PROD_SSH_KEY secret of the
#   offload repository; it is printed once, at the end).
# - Writes /opt/offload/.env.prod with new random secrets if it does not exist. The secrets never leave the VM.
#   The keys of outside services (Stripe, SMTP2GO, Kit, reCAPTCHA, Google Maps) are left empty: fill them in by hand.
set -euo pipefail

APP=/opt/offload
KEY=/home/deploy/.ssh/github_deploy_offload

id deploy >/dev/null 2>&1 || { echo "the deploy user does not exist: run Sportlyn's vm-bootstrap.sh first"; exit 1; }
command -v docker >/dev/null || { echo "Docker is not installed: run Sportlyn's vm-bootstrap.sh first"; exit 1; }

install -d -m 750 -o deploy -g deploy "$APP"

FRESH_KEY=false
if [ ! -f "$KEY" ]; then
  sudo -u deploy ssh-keygen -t ed25519 -N '' -C 'github-actions-offload' -f "$KEY" >/dev/null
  cat "$KEY.pub" >> /home/deploy/.ssh/authorized_keys
  FRESH_KEY=true
fi

if [ ! -f "$APP/.env.prod" ]; then
  secret() { openssl rand -hex 32; }
  OWNER="$(secret)"; APPPW="$(secret)"; REALTIME="$(secret)"; RETENTION="$(secret)"
  umask 077
  cat > "$APP/.env.prod" <<ENV
# Production settings for Offload. Readable only by the deploy user. Variables: .env.example in the repository.
IMAGE_TAG=
GCP_PROJECT_ID=astra-business-os
# The test address first; the real domain at go-live (docs/implementation/08. shared_vm_hosting.md).
APP_URL=https://test.offloadagency.com
NEXT_PUBLIC_REALTIME_URL=wss://test.offloadagency.com/ws
REALTIME_PORT=3001
LOG_LEVEL=info

POSTGRES_PASSWORD=$(secret)
DB_OWNER_PASSWORD=${OWNER}
DB_APP_PASSWORD=${APPPW}
DB_REALTIME_PASSWORD=${REALTIME}
DB_RETENTION_PASSWORD=${RETENTION}
# Inside the Docker network the database is called db. compose.prod.yaml sets the right one for each service.
DATABASE_URL=postgresql://offload_app:${APPPW}@db:5432/offload
DATABASE_URL_OWNER=postgresql://offload_owner:${OWNER}@db:5432/offload
DATABASE_URL_REALTIME=postgresql://offload_realtime:${REALTIME}@db:5432/offload
DATABASE_URL_RETENTION=postgresql://offload_retention:${RETENTION}@db:5432/offload

BETTER_AUTH_SECRET=$(secret)
JOB_SECRET=$(secret)

STORAGE_DRIVER=gcs
GCS_UPLOADS_BUCKET=offload-uploads
GCS_USER_CONTENT_BUCKET=offload-user-content
# Database backups (pgBackRest). The bucket must exist before the first deploy: without it WAL files cannot be archived.
BACKUP_BUCKET=offload-backups

# Email is not set up yet: links are written to the worker log, and with OUTBOUND_MODE=redirect nothing reaches users.
EMAIL_DRIVER=log
OUTBOUND_MODE=redirect
OUTBOUND_REDIRECT_EMAIL=
EMAIL_FROM_NAME=Offload
EMAIL_FROM_ADDRESS=
SMTP2GO_API_KEY=
EMAIL_TEST_TEMPLATE_ID=
SMTP2GO_WEBHOOK_SECRET=

# Fill these in by hand (nano /opt/offload/.env.prod). Use the Stripe TEST key while the site is on the test address.
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PORTAL_CONFIGURATION_ID=
RECAPTCHA_SECRET_KEY=
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=
NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY=
GOOGLE_PLACES_SERVER_KEY=
KIT_API_KEY=
KIT_WEBHOOK_SECRET=
KIT_TAG_ID=

NEXT_PUBLIC_GLITCHTIP_DSN=
GLITCHTIP_DSN=
ENV
  chown deploy:deploy "$APP/.env.prod"
  chmod 600 "$APP/.env.prod"
  echo "wrote $APP/.env.prod with new secrets"
fi

echo "done: $APP"
if [ "$FRESH_KEY" = true ]; then
  echo
  echo "Private key for the PROD_SSH_KEY secret of the offload repository (shown once, copy all lines):"
  cat "$KEY"
fi
