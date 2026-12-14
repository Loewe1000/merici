#!/usr/bin/env bash
# Deploy auf die Synology: Quellcode hochladen, dort mit Docker bauen und (neu) starten.
#   scripts/deploy-synology.sh            (nutzt den SSH-Host "synology-nutrotto" aus ~/.ssh/config)
#   SYNOLOGY_HOST=... REMOTE_DIR=... scripts/deploy-synology.sh
# Auf der Synology bleiben REMOTE_DIR/.env und REMOTE_DIR/data/ unangetastet.
set -euo pipefail

# Seit 30.9.2026 läuft Merici Informatik auf dem Schulserver (scripts/deploy-schulserver.sh). Auf der Synology belegt jetzt
# der Container „nutrotto-umleitung“ Port 8787 und leitet auf den Schulserver weiter – ein Deploy hier würde die alte
# Instanz wieder starten. Nur mit ausdrücklichem FORCE_SYNOLOGY=1.
if [ "${FORCE_SYNOLOGY:-}" != "1" ]; then
  echo "✗ Veraltet: Deploy läuft jetzt über scripts/deploy-schulserver.sh (FORCE_SYNOLOGY=1 erzwingt die Synology)." >&2
  exit 1
fi

# Diese Skripte packen den Arbeitsordner samt nicht committeter Änderungen: nur von main
. "$(dirname "$0")/../../../scripts/deploy-sperre.sh"
deploy_nur_main
. "$(dirname "$0")/../../../scripts/deploy-env.sh"
deploy_require NUTROTTO_SYNOLOGY_HOST NUTROTTO_SYNOLOGY_REMOTE_DIR
HOST="${SYNOLOGY_HOST:-$NUTROTTO_SYNOLOGY_HOST}"
REMOTE_DIR="${REMOTE_DIR:-$NUTROTTO_SYNOLOGY_REMOTE_DIR}"
# Arbeitsverzeichnis = Monorepo-Wurzel (Build-Kontext); hochgeladen werden Wurzeldateien, packages/ und apps/merici-informatik
cd "$(dirname "$0")/../../.."
APP=apps/merici-informatik

echo "→ Prüfe SSH-Verbindung zu $HOST …"
ssh -o BatchMode=yes "$HOST" true

echo "→ Prüfe Docker-Rechte (sudo ohne Passwort) …"
if ! ssh "$HOST" "sudo -n /usr/local/bin/docker version --format '{{.Server.Version}}'" >/dev/null 2>&1; then
  echo "✗ Auf der Synology fehlt die sudo-Regel für Docker (siehe docs/DEPLOY-SYNOLOGY.md, Schritt 4)." >&2
  exit 1
fi

echo "→ Lade Quellcode nach $REMOTE_DIR/app hoch …"
COPYFILE_DISABLE=1 tar czf - \
  --exclude node_modules --exclude dist --exclude data --exclude .env --exclude '.env.*' \
  --exclude .DS_Store --exclude .claude --exclude docs --exclude .git \
  --exclude Didaktik --exclude 'Jahrgang-*' --exclude '*.log' --exclude 'run-checks*.sh' \
  --exclude '_*.tmp.ts' --exclude 'scratch*'  --exclude tmp \
  package.json package-lock.json .dockerignore packages "$APP" | ssh "$HOST" "mkdir -p '$REMOTE_DIR/data' && rm -rf '$REMOTE_DIR/app.new' && mkdir -p '$REMOTE_DIR/app.new' && tar xzf - -C '$REMOTE_DIR/app.new' && rm -rf '$REMOTE_DIR/app' && mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'"

if ! ssh "$HOST" "test -f '$REMOTE_DIR/.env'"; then
  echo "✗ $REMOTE_DIR/.env fehlt auf der Synology (Vorlage: .env.example, siehe docs/DEPLOY-SYNOLOGY.md)." >&2
  exit 1
fi

echo "→ Baue und starte den Container (dauert beim ersten Mal einige Minuten) …"
ssh "$HOST" "cd '$REMOTE_DIR/app' && sudo -n /usr/local/bin/docker compose -p nutrotto -f $APP/docker-compose.yml --env-file ../.env up -d --build --remove-orphans && sudo -n /usr/local/bin/docker image prune -f >/dev/null"

echo "→ Warte auf den Healthcheck …"
for i in $(seq 1 30); do
  status=$(ssh "$HOST" "sudo -n /usr/local/bin/docker inspect -f '{{.State.Health.Status}}' nutrotto" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then echo "✓ Merici Informatik läuft."; ssh "$HOST" "sudo -n /usr/local/bin/docker logs --tail 15 nutrotto"; exit 0; fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
ssh "$HOST" "sudo -n /usr/local/bin/docker logs --tail 50 nutrotto" >&2
exit 1
