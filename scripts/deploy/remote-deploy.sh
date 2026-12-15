#!/bin/bash
# Runs on the production VM, from the deploy workflow:  ssh deploy@vm 'bash -s' < scripts/deploy/remote-deploy.sh <image tag>
# The files compose.yaml, compose.prod.yaml and docker/ were copied to /opt/offload just before, together with
# .env.prod.new: the settings the workflow built from the GitHub environment `production`. They replace .env.prod here
# on every deploy, so .env.prod is never edited by hand. Only IMAGE_TAG is kept from the old file.
# If the new version does not become healthy within two minutes, the previous image tag is started again.
set -euo pipefail

NEW_TAG="${1:?image tag missing}"
cd /opt/offload

# The script arrives on stdin (`ssh ... 'bash -s' < remote-deploy.sh`) and docker compose reads stdin too, so it would
# swallow the rest of the script. Every compose call gets an empty stdin.
compose() { docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod "$@" < /dev/null; }

# Images that come from the registry. The database image (db, backup) is built on the VM and cannot be pulled.
REGISTRY_SERVICES="web realtime worker migrate"

PREVIOUS_TAG="$(grep -sE '^IMAGE_TAG=' .env.prod | cut -d= -f2- || true)"

[ -s .env.prod.new ] || { echo ".env.prod.new is missing: the workflow did not copy the settings"; exit 1; }
chmod 600 .env.prod.new
mv -f .env.prod.new .env.prod

set_tag() {
  if grep -qE '^IMAGE_TAG=' .env.prod; then
    sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$1/" .env.prod
  else
    echo "IMAGE_TAG=$1" >> .env.prod
  fi
}

healthy() {
  for _ in $(seq 1 24); do
    if compose exec -T web node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
      return 0
    fi
    sleep 5
  done
  return 1
}

set_tag "$NEW_TAG"
compose build db
# shellcheck disable=SC2086 # the list is meant to split into one argument per service
compose --profile tools pull $REGISTRY_SERVICES
# Migrations first: they only add to the schema, so the old version keeps working while they run.
compose --profile tools run --rm -T migrate
compose up -d --remove-orphans

if healthy; then
  echo "deployed $NEW_TAG"
  docker image prune -f >/dev/null
  exit 0
fi

echo "the new version is not healthy"
if [ -n "$PREVIOUS_TAG" ]; then
  echo "going back to $PREVIOUS_TAG"
  set_tag "$PREVIOUS_TAG"
  # shellcheck disable=SC2086
  compose --profile tools pull $REGISTRY_SERVICES
  compose up -d --remove-orphans
fi
exit 1
