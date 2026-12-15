#!/usr/bin/env bash
# Creates the three Offload buckets and the access they need (docs/implementation/08, section 2, steps 5 to 8).
# Safe to run again: anything that already exists is left as it is.
#
# Run it in Google Cloud Shell, or anywhere gcloud is signed in with a user who may create buckets and edit IAM:
#   bash scripts/deploy/gcp-buckets.sh
# To use other names (bucket names are global, so one may be taken):
#   PREFIX=offloadagency bash scripts/deploy/gcp-buckets.sh
# Then set the printed names as variables in the GitHub environment `production`.
set -euo pipefail

PROJECT="${PROJECT:-astra-business-os}"
REGION="${REGION:-europe-west2}"
PREFIX="${PREFIX:-offload}"
VM_SA="${VM_SA:-sportlyn-vm@${PROJECT}.iam.gserviceaccount.com}"
ORIGINS="${ORIGINS:-https://test.offloadagency.com https://offloadagency.com}"

UPLOADS="${PREFIX}-uploads"
CONTENT="${PREFIX}-user-content"
BACKUPS="${PREFIX}-backups"

echo "Project $PROJECT, region $REGION, service account $VM_SA"

if ! gcloud iam service-accounts describe "$VM_SA" --project="$PROJECT" >/dev/null 2>&1; then
  echo "The service account $VM_SA does not exist in $PROJECT. Check the name in the console (IAM > Service accounts) and run again with VM_SA=<email>." >&2
  exit 1
fi

echo "Enabling APIs"
gcloud services enable artifactregistry.googleapis.com iamcredentials.googleapis.com storage.googleapis.com --project="$PROJECT"

create_bucket() {
  local name="$1"
  if gcloud storage buckets describe "gs://$name" --project="$PROJECT" >/dev/null 2>&1; then
    echo "Bucket $name exists"
  else
    echo "Creating bucket $name"
    gcloud storage buckets create "gs://$name" --project="$PROJECT" --location="$REGION" \
      --uniform-bucket-level-access --public-access-prevention
  fi
}

create_bucket "$UPLOADS"
create_bucket "$CONTENT"
create_bucket "$BACKUPS"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Raw uploads are only a hand-over (the processed files go to the user-content bucket), so they are deleted after 1 day.
cat > "$TMP/lifecycle.json" <<'JSON'
{ "rule": [ { "action": { "type": "Delete" }, "condition": { "age": 1 } } ] }
JSON
gcloud storage buckets update "gs://$UPLOADS" --lifecycle-file="$TMP/lifecycle.json"

# The browser uploads straight to the uploads bucket with a signed PUT link.
ORIGIN_JSON=""
for o in $ORIGINS; do ORIGIN_JSON="${ORIGIN_JSON:+$ORIGIN_JSON, }\"$o\""; done
cat > "$TMP/cors.json" <<JSON
[ { "origin": [ $ORIGIN_JSON ], "method": ["PUT"], "responseHeader": ["Content-Type", "x-goog-content-length-range"], "maxAgeSeconds": 3600 } ]
JSON
gcloud storage buckets update "gs://$UPLOADS" --cors-file="$TMP/cors.json"

# The backups bucket has no age rule on purpose: pgBackRest deletes backups older than 30 days itself,
# and an age rule could delete archive.info or WAL that a kept backup still needs.

for b in "$UPLOADS" "$CONTENT" "$BACKUPS"; do
  echo "Giving $VM_SA access to $b"
  gcloud storage buckets add-iam-policy-binding "gs://$b" --project="$PROJECT" \
    --member="serviceAccount:$VM_SA" --role="roles/storage.objectUser" >/dev/null
done

# Offload gives browsers signed upload and read links, and signing needs this role on the account itself.
echo "Letting $VM_SA sign links as itself"
gcloud iam service-accounts add-iam-policy-binding "$VM_SA" --project="$PROJECT" \
  --member="serviceAccount:$VM_SA" --role="roles/iam.serviceAccountTokenCreator" >/dev/null

echo
echo "Done. Values for the GitHub environment production (variables):"
echo "GCP_PROJECT_ID=$PROJECT"
echo "GCS_UPLOADS_BUCKET=$UPLOADS"
echo "GCS_USER_CONTENT_BUCKET=$CONTENT"
echo "BACKUP_BUCKET=$BACKUPS"
