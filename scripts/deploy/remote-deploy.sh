#!/bin/bash
# Runs on the production VM, from the deploy workflow:  ssh deploy@vm 'bash -s' < scripts/deploy/remote-deploy.sh <image tag>
# The files compose.yaml, compose.prod.yaml and docker/ were copied to /opt/offload just before. .env.prod lives only here.
# If the new version does not become healthy within 60 seconds, the previous image tag is started again.
set -euo pipefail

NEW_TAG="${1:?image tag missing}"
cd /opt/offload

compose() { docker compose -f compose.yaml -f compose.prod.yaml --env-file .env.prod "$@"; }

PREVIOUS_TAG="$(grep -E '^IMAGE_TAG=' .env.prod | cut -d= -f2- || true)"

set_tag() {
  if grep -qE '^IMAGE_TAG=' .env.prod; then
    sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$1/" .env.prod
  else
    echo "IMAGE_TAG=$1" >> .env.prod
  fi
}

healthy() {
  for _ in $(seq 1 12); do
    if compose exec -T web node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
      return 0
    fi
    sleep 5
  done
  return 1
}

set_tag "$NEW_TAG"
compose build db
compose pull --ignore-buildable
# Migrations first: they only add to the schema, so the old version keeps working while they run.
compose --profile tools run --rm migrate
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
  compose pull --ignore-buildable
  compose up -d --remove-orphans
fi
exit 1
