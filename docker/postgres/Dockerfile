# PostgreSQL 16 with pgBackRest, for production (compose.prod.yaml). Development uses the plain postgres:16 image.
# ca-certificates: pgBackRest checks the certificate of storage.googleapis.com, and the base image has no CA bundle.
FROM postgres:16
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates pgbackrest && rm -rf /var/lib/apt/lists/*
COPY pgbackrest.conf /etc/pgbackrest/pgbackrest.conf
COPY backup.sh /usr/local/bin/offload-backup.sh
RUN chmod +x /usr/local/bin/offload-backup.sh
