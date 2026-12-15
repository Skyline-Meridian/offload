#!/bin/bash
# Runs once, when the database volume is first created. GlitchTip (error tracking) uses its own database in the
# same server. Skipped when GLITCHTIP_DB_PASSWORD is empty, which is the case on a development machine.
set -e

if [ -z "${GLITCHTIP_DB_PASSWORD}" ]; then
  echo "GLITCHTIP_DB_PASSWORD is empty: no GlitchTip database created"
  exit 0
fi

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE ROLE glitchtip LOGIN PASSWORD '${GLITCHTIP_DB_PASSWORD}';
  CREATE DATABASE glitchtip OWNER glitchtip;
EOSQL
