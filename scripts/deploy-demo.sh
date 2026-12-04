#!/usr/bin/env bash
# Deploy der Demo-Instanz (alle Fächer in einem Container, apps/merici-alle, mit Einladungscodes) auf eine Synology oder einen
# anderen Docker-Host per SSH. Mathe unter …/mathe/, Physik unter …/physik/, Informatik unter …/informatik/.
#   scripts/deploy-demo.sh
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env):
#   DEMO_HOST         SSH-Ziel (Alias aus ~/.ssh/config), z. B. synology
#   DEMO_REMOTE_DIR   Ordner auf dem Host, z. B. /volume1/docker/merici-demo
#   DEMO_DOCKER       Docker-Aufruf auf dem Host (Vorgabe: „sudo -n /usr/local/bin/docker“ wie auf der Synology)
#
# Hochgeladen wird genau der letzte Commit (git archive), nie halbfertige Änderungen. Auf dem Host bleiben
# DEMO_REMOTE_DIR/.env und DEMO_REMOTE_DIR/data/ unangetastet; vor dem Austausch wird die Datenbank gesichert.
#
# Einmalig auf dem Host DEMO_REMOTE_DIR/.env anlegen (Vorlage apps/merici-alle/.env.example), mindestens:
#   PUBLIC_URL=https://demo.example.org   SESSION_SECRET=<openssl rand -hex 32>
#   EINLADUNGEN=true   DEMO_MODE=false   DEMO_UID=1024   DEMO_GID=100   (Synology: Besitzer von data/)
# PUBLIC_URL ohne Fach. Die Mathe-Datenbank behält ihren alten Namen (MATHE__DATABASE_PATH, ergänzt dieses Skript in der .env).
# Beim ersten Start schreibt jedes Fach den Link zur Einrichtung des Admin-Kontos ins Protokoll (Ausgabe unten).
set -euo pipefail

cd "$(dirname "$0")/.."
. scripts/deploy-env.sh
deploy_require DEMO_HOST DEMO_REMOTE_DIR
HOST="$DEMO_HOST"
REMOTE_DIR="$DEMO_REMOTE_DIR"
DOCKER="${DEMO_DOCKER:-sudo -n /usr/local/bin/docker}"
APP=apps/merici-alle
NAME=merici-demo
FAECHER_APPS="apps/merici-mathe apps/merici-physik apps/merici-informatik"

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "⚠ Nicht committete Änderungen werden NICHT hochgeladen (es geht Commit $REV hoch)."
fi

echo "→ Prüfe SSH und Docker auf $HOST …"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || {
  echo "✗ Docker auf $HOST nicht erreichbar (Synology: sudo-Regel für Docker, siehe apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md)." >&2; exit 1; }
remote "test -f '$REMOTE_DIR/.env'" || { echo "✗ $REMOTE_DIR/.env fehlt auf $HOST (siehe Kopf dieses Skripts)." >&2; exit 1; }

echo "→ Sichere die Datenbank (falls vorhanden) …"
remote "set -e; mkdir -p '$REMOTE_DIR/data' '$REMOTE_DIR/backup'; stempel=\$(date +%Y%m%d-%H%M%S);
  for db in '$REMOTE_DIR'/data/*.sqlite; do [ -f \"\$db\" ] && cp \"\$db\" \"$REMOTE_DIR/backup/vor-deploy-\$stempel-\$(basename \"\$db\")\"; done;
  ls -1t '$REMOTE_DIR'/backup/vor-deploy-*.sqlite 2>/dev/null | tail -n +31 | xargs -r rm -f"
# Einmalig in der .env ergänzen: Mathe behält die Datenbank der früheren Einzel-Demo; Name, Port und Besitzer für
# apps/merici-alle/docker-compose.yml aus den bisherigen DEMO_-Werten (Variablen vor sudo kämen bei Docker nicht an)
remote "set -e; cd '$REMOTE_DIR'; wert() { v=\$(grep -E \"^\$1=\" .env | tail -n 1 | cut -d= -f2-); echo \"\${v:-\$2}\"; }
  [ -z \"\$(tail -c 1 .env)\" ] || echo >> .env
  for kv in MATHE__DATABASE_PATH=/data/$NAME.sqlite MERICI_NAME=$NAME MERICI_PORT=\$(wert DEMO_PORT 8790) MERICI_UID=\$(wert DEMO_UID 1000) MERICI_GID=\$(wert DEMO_GID 1000); do
    grep -q \"^\${kv%%=*}=\" .env || printf '%s\\n' \"\$kv\" >> .env
  done"

echo "→ Lade Commit $REV hoch …"
BUILD_JSON="{\"rev\":\"$REV\",\"commitAt\":\"$(git log -1 --format=%cI)\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"
# shellcheck disable=SC2086
git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" $FAECHER_APPS \
    ":(exclude)apps/merici-mathe/docs" ":(exclude)apps/merici-physik/docs" ":(exclude)apps/merici-informatik/docs" \
  | remote "set -e; rm -rf '$REMOTE_DIR/app.new'; mkdir -p '$REMOTE_DIR/app.new'; tar xzf - -C '$REMOTE_DIR/app.new';
            for a in $FAECHER_APPS; do echo '$BUILD_JSON' > '$REMOTE_DIR/app.new/'\$a/build-info.json; done; rm -rf '$REMOTE_DIR/app'; mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'"

echo "→ Baue und starte (beim ersten Mal einige Minuten) …"
# --remove-orphans räumt den früheren Einzel-Container ab (gleiches Projekt merici-demo, anderer Dienstname)
remote "cd '$REMOTE_DIR/app' && $DOCKER compose -p $NAME -f $APP/docker-compose.yml --env-file ../.env up -d --build --remove-orphans && $DOCKER image prune -f >/dev/null"

echo "→ Warte auf den Healthcheck …"
for _ in $(seq 1 60); do
  status=$(remote "$DOCKER inspect -f '{{.State.Health.Status}}' $NAME" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then echo "✓ Demo läuft (Commit $REV)."; remote "$DOCKER logs --tail 20 $NAME"; exit 0; fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
remote "$DOCKER logs --tail 60 $NAME" >&2
exit 1
