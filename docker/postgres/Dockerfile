# PostgreSQL 16 with pgBackRest, for production (compose.prod.yaml). Development uses the plain postgres:16 image.
FROM postgres:16
RUN apt-get update && apt-get install -y --no-install-recommends pgbackrest && rm -rf /var/lib/apt/lists/*
COPY pgbackrest.conf /etc/pgbackrest/pgbackrest.conf
COPY backup.sh /usr/local/bin/offload-backup.sh
RUN chmod +x /usr/local/bin/offload-backup.sh
