#!/bin/sh
# Deploys the latest main branch on the VPS. Run as root: sh /srv/udayan/app/deploy/update.sh
set -eu
cd /srv/udayan/app
sudo -u udayan git pull --ff-only
sudo -u udayan npm ci --no-audit --no-fund
# The free voice model for blog audio (about 330 MB, downloaded once into .models/).
sudo -u udayan node scripts/narrate.mjs --prefetch || echo 'narration model: download failed, audio will retry later'
sudo -u udayan sh -c 'set -a; . /srv/udayan/.env; set +a; npm run build'
systemctl restart udayan
sleep 3
curl -fsS -o /dev/null -w "site: %{http_code}\n" http://127.0.0.1:3000/
