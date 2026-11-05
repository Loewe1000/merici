#!/usr/bin/env bash
# Deploy auf den Schulserver (Plesk, Docker): Datenbank sichern, Quellcode hochladen, dort bauen und neu starten.
#   scripts/deploy-schulserver.sh
#   SCHULSERVER_HOST=... REMOTE_DIR=... scripts/deploy-schulserver.sh
# Server, Pfade und Adressen stehen in deploy.local.env im Wurzelordner (nicht eingecheckt, Vorlage: deploy.example.env).
# Auf dem Server bleiben REMOTE_DIR/.env, REMOTE_DIR/data/ und REMOTE_DIR/backup/ unangetastet.
# Erreichbar ist die App über Plesk (Subdomain und nginx-Weiterleitung auf den Port der App, siehe REMOTE_DIR/.env).
set -euo pipefail

KEEP_BACKUPS="${KEEP_BACKUPS:-20}"
# Arbeitsverzeichnis = Monorepo-Wurzel (Build-Kontext); hochgeladen werden Wurzeldateien, packages/ und apps/merici
cd "$(dirname "$0")/../../.."
. scripts/deploy-env.sh
deploy_require SCHULSERVER_HOST MERICI_REMOTE_DIR MERICI_PUBLIC_URL START_URL
HOST="${SCHULSERVER_HOST}"
REMOTE_DIR="${REMOTE_DIR:-$MERICI_REMOTE_DIR}"
PUBLIC_URL="${PUBLIC_URL:-$MERICI_PUBLIC_URL}"
APP=apps/merici

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

echo "→ Prüfe SSH-Verbindung zu $HOST …"
remote true

if ! remote "test -f '$REMOTE_DIR/.env'"; then
  echo "✗ $REMOTE_DIR/.env fehlt auf dem Server (Vorlage: .env.example)." >&2
  exit 1
fi

echo "→ Sichere die Datenbank (vor möglichen Schema-Änderungen) …"
remote "set -e; mkdir -p '$REMOTE_DIR/backup'; chmod 700 '$REMOTE_DIR/backup'
  stamp=\$(date +%Y%m%d-%H%M%S)
  if docker inspect -f '{{.State.Running}}' mericimathe 2>/dev/null | grep -q true; then
    docker exec mericimathe node -e \"new (require('node:sqlite').DatabaseSync)('/data/mericimathe.sqlite').exec(\\\"VACUUM INTO '/data/deploy-backup.sqlite'\\\")\"
    mv '$REMOTE_DIR/data/deploy-backup.sqlite' \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
    chmod 640 \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
  elif [ -f '$REMOTE_DIR/data/mericimathe.sqlite' ]; then
    cp '$REMOTE_DIR/data/mericimathe.sqlite' \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
  fi
  ls -1t '$REMOTE_DIR'/backup/vor-deploy-*.sqlite 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
  echo \"  Sicherung: backup/vor-deploy-\$stamp.sqlite\""

# Hochgeladen wird genau der letzte Commit (git archive) – nie halbfertige Änderungen aus dem Arbeitsordner,
# und ohne macOS-Dateiattribute (die früher tausende „Ignoring unknown extended header keyword“-Zeilen erzeugten)
REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "⚠ Im Arbeitsordner gibt es nicht committete Änderungen – sie werden NICHT hochgeladen (es geht Commit $REV hoch)."
  if [ "${ALLOW_DIRTY:-}" != "1" ]; then
    printf "  Trotzdem deployen? [j/N] "
    read -r answer
    case "$answer" in j|J|ja|Ja) ;; *) echo "Abgebrochen."; exit 1 ;; esac
  fi
fi

echo "→ Lade Commit $REV ($(git log -1 --format=%s | cut -c1-70)) nach $REMOTE_DIR/app hoch …"
# Auf dem Server entsteht REMOTE_DIR/app/ = Teilmenge des Monorepos (package.json, package-lock.json, .dockerignore, packages/, apps/<app>/)
git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" \
  ":(exclude)$APP/docs" ":(exclude)$APP/Didaktik" ":(exclude)$APP/Jahrgang-*" ":(exclude)$APP/scratch*" ":(exclude)$APP/.claude" \
  | remote "rm -rf '$REMOTE_DIR/app.new' && mkdir -p '$REMOTE_DIR/app.new' && tar xzf - -C '$REMOTE_DIR/app.new' && echo '$REV' > '$REMOTE_DIR/app.new/.deployed-rev' && rm -rf '$REMOTE_DIR/app' && mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'"

# Fester Compose-Projektname: ohne -p hieße das Projekt nach dem Ordner „app“ – wie bei den anderen Apps auf dem Server,
# und --remove-orphans würde deren Container entfernen (so geschehen am 31.10.2026).
echo "→ Baue und starte den Container (dauert einige Minuten) …"
remote "cd '$REMOTE_DIR/app' && START_URL='$START_URL' docker compose -p mericimathe -f $APP/docker-compose.yml --env-file ../.env up -d --build --remove-orphans && docker image prune -f >/dev/null"

echo "→ Warte auf den Healthcheck …"
for _ in $(seq 1 40); do
  status=$(remote "docker inspect -f '{{.State.Health.Status}}' mericimathe" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then
    code=$(curl -s -o /dev/null -w '%{http_code}' "$PUBLIC_URL/api/config" || true)
    echo "✓ Merici-Mathe läuft ($PUBLIC_URL, API $code)."
    remote "docker logs --tail 12 mericimathe"
    exit 0
  fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
remote "docker logs --tail 50 mericimathe" >&2
echo "  Die Datenbank vor dem Deploy liegt in $REMOTE_DIR/backup/." >&2
exit 1
