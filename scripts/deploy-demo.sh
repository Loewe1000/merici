#!/usr/bin/env bash
# Deploy der Demo-Instanz (Merici Mathe mit Einladungscodes) auf eine Synology oder einen anderen Docker-Host per SSH.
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
# Einmalig auf dem Host DEMO_REMOTE_DIR/.env anlegen (Vorlage apps/merici-mathe/.env.example), mindestens:
#   PUBLIC_URL=https://demo.example.org   SESSION_SECRET=<openssl rand -hex 32>
#   EINLADUNGEN=true   DEMO_MODE=false   DEMO_UID=1024   DEMO_GID=100   (Synology: Besitzer von data/)
# Beim ersten Start schreibt der Server den Link zur Einrichtung des Admin-Kontos ins Protokoll (Ausgabe unten).
set -euo pipefail

cd "$(dirname "$0")/.."
. scripts/deploy-env.sh
deploy_require DEMO_HOST DEMO_REMOTE_DIR
HOST="$DEMO_HOST"
REMOTE_DIR="$DEMO_REMOTE_DIR"
DOCKER="${DEMO_DOCKER:-sudo -n /usr/local/bin/docker}"
APP=apps/merici-mathe
NAME=merici-demo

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
remote "set -e; mkdir -p '$REMOTE_DIR/data' '$REMOTE_DIR/backup'; if [ -f '$REMOTE_DIR/data/$NAME.sqlite' ]; then
  cp '$REMOTE_DIR/data/$NAME.sqlite' \"$REMOTE_DIR/backup/vor-deploy-\$(date +%Y%m%d-%H%M%S).sqlite\";
  ls -1t '$REMOTE_DIR'/backup/vor-deploy-*.sqlite | tail -n +11 | xargs -r rm -f; fi"

echo "→ Lade Commit $REV hoch …"
BUILD_JSON="{\"rev\":\"$REV\",\"commitAt\":\"$(git log -1 --format=%cI)\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"
git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" ":(exclude)$APP/docs" \
  | remote "set -e; rm -rf '$REMOTE_DIR/app.new'; mkdir -p '$REMOTE_DIR/app.new'; tar xzf - -C '$REMOTE_DIR/app.new';
            echo '$BUILD_JSON' > '$REMOTE_DIR/app.new/$APP/build-info.json'; rm -rf '$REMOTE_DIR/app'; mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'"

echo "→ Baue und starte (beim ersten Mal einige Minuten) …"
remote "cd '$REMOTE_DIR/app' && $DOCKER compose -p $NAME -f $APP/docker-compose.demo.yml --env-file ../.env up -d --build && $DOCKER image prune -f >/dev/null"

echo "→ Warte auf den Healthcheck …"
for _ in $(seq 1 40); do
  status=$(remote "$DOCKER inspect -f '{{.State.Health.Status}}' $NAME" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then echo "✓ Demo läuft (Commit $REV)."; remote "$DOCKER logs --tail 20 $NAME"; exit 0; fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
remote "$DOCKER logs --tail 60 $NAME" >&2
exit 1
