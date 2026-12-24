#!/bin/sh
# Deploys the latest main branch on the VPS. Run as root: sh /srv/udayan/app/deploy/update.sh
set -eu
cd /srv/udayan/app
# The guides in docs/ are for Claude and stay in the repository. This keeps them off the server, and removes any already here.
sudo -u udayan git sparse-checkout set --no-cone '/*' '!/docs/'
sudo -u udayan git pull --ff-only
sudo -u udayan npm ci --no-audit --no-fund
# Blog audio: the Indian English voice (Svara) runs on llama.cpp from Ubuntu's own packages.
command -v llama-server >/dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q llama.cpp
# The free voice models (about 4 GB, downloaded once into .models/; the site itself can't write there).
sudo -u udayan node scripts/narrate.mjs --prefetch || echo 'narration models: download failed, audio will retry after the next deploy'
sudo -u udayan sh -c 'set -a; . /srv/udayan/.env; set +a; npm run build'
systemctl restart udayan
sleep 3
curl -fsS -o /dev/null -w "site: %{http_code}\n" http://127.0.0.1:3000/
