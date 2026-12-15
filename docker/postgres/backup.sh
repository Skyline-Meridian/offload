#!/bin/sh
# The `backup` service: creates the pgBackRest stanza, takes a first full backup if there is none, then takes a full
# backup every night at 03:00 UTC. WAL files are archived continuously by the database itself (archive_command in
# compose.prod.yaml), so a stanza that cannot be created is retried until it works instead of being skipped.
set -eu

until pg_isready -h /var/run/postgresql -U postgres >/dev/null 2>&1; do
  echo "waiting for the database"
  sleep 5
done

until pgbackrest --stanza=offload stanza-create; do
  echo "stanza-create failed, trying again in 60 seconds"
  sleep 60
done

if ! pgbackrest --stanza=offload info | grep -q "full backup:"; then
  echo "no backup yet, taking the first full backup"
  pgbackrest --stanza=offload --type=full backup || echo "first backup failed"
fi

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
