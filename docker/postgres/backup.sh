#!/bin/sh
# The `backup` service: creates the pgBackRest stanza, then takes a full backup every night at 03:00 UTC.
# WAL files are archived continuously by the database itself (archive_command in compose.prod.yaml).
set -eu

until pg_isready -h /var/run/postgresql -U postgres >/dev/null 2>&1; do
  echo "waiting for the database"
  sleep 5
done

pgbackrest --stanza=offload stanza-create || true

while true; do
  now=$(date -u +%s)
  next=$(date -u -d "today 03:00" +%s)
  if [ "$next" -le "$now" ]; then
    next=$(date -u -d "tomorrow 03:00" +%s)
  fi
  echo "next backup in $((next - now)) seconds"
  sleep $((next - now))
  pgbackrest --stanza=offload --type=full backup || echo "backup failed"
done
