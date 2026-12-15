#!/bin/bash
# Adds Offload to the shared VM (sportlyn-vm), after Sportlyn's scripts/deploy/vm-bootstrap.sh has set the VM up
# (data disk, swap, Docker, the `deploy` user). Safe to run again: every step checks first.
#   gcloud compute scp scripts/deploy/vm-add-offload.sh sportlyn-vm:/tmp/ --zone=europe-west2-b
#   gcloud compute ssh sportlyn-vm --zone=europe-west2-b --command "sudo bash /tmp/vm-add-offload.sh"
#
# - Creates /opt/offload for the deploy user.
# - Creates a second SSH key for the Offload workflow. The private half is never printed: it is read straight into the
#   SSH_KEY secret of the GitHub environment `production` (sudo cat /home/deploy/.ssh/github_deploy_offload).
# It does not create .env.prod. The settings live in the GitHub environment `production`, and every deploy writes
# /opt/offload/.env.prod from them (docs/implementation/08. shared_vm_hosting.md, section 3).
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

echo "done: $APP"
if [ "$FRESH_KEY" = true ]; then echo "created the deploy key $KEY (public half: $(cut -d' ' -f1,2 "$KEY.pub" | cut -c1-40)...)"; fi
echo "The private key is not printed. Read it into the SSH_KEY secret with: sudo cat $KEY"
