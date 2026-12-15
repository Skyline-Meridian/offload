#!/bin/bash
# Installs Caddy on the shared VM as a normal service (not in Docker) and sets it up like nginx: one main file that
# imports one site file per domain from /etc/caddy/sites/. Safe to run again.
#
#   gcloud compute scp scripts/deploy/edge/offload.caddy <path to Sportlyn>/scripts/deploy/edge/sportlyn.caddy \
#     scripts/deploy/edge/install-caddy.sh sportlyn-vm:/tmp/ --zone=europe-west2-b
#   gcloud compute ssh sportlyn-vm --zone=europe-west2-b --command \
#     "sudo bash /tmp/install-caddy.sh admin@example.com /tmp/offload.caddy /tmp/sportlyn.caddy"
#
# Usage: install-caddy.sh <email for Let's Encrypt> <site file>...
# The service is left stopped and disabled on purpose: while Sportlyn's old proxy container still owns ports 80
# and 443, Caddy cannot start. The last message says how to start it.
set -euo pipefail

EMAIL="${1:?the email address for the certificates is missing}"
shift
[ "$#" -ge 1 ] || { echo "give at least one site file"; exit 1; }

if ! command -v caddy >/dev/null; then
  apt-get update
  apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' -o /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update
  apt-get install -y caddy
fi

# The package starts Caddy with its sample page. Stop it until our files are in place.
systemctl disable --now caddy || true

install -d -m 755 /etc/caddy/sites
cat > /etc/caddy/Caddyfile <<CADDY
# Managed by scripts/deploy/edge/install-caddy.sh. One file per site in /etc/caddy/sites/, like nginx server blocks.
{
	email ${EMAIL}
}

import /etc/caddy/sites/*.caddy
CADDY

for file in "$@"; do
  install -m 644 "$file" "/etc/caddy/sites/$(basename "$file")"
done

caddy validate --config /etc/caddy/Caddyfile
echo
echo "Caddy is installed and the configuration is valid. Sites:"
ls -1 /etc/caddy/sites
echo
echo "To start it (only when nothing else listens on ports 80 and 443):"
echo "  sudo systemctl enable --now caddy"
echo "To apply a changed site file later:"
echo "  sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy"
