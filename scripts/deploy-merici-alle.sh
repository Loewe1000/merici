#!/usr/bin/env bash
# Deploy des gemeinsamen Containers (apps/merici-alle: alle Fächer unter einer Adresse) per SSH auf eine
# Synology oder einen anderen Docker-Host: letzten Commit hochladen, dort bauen und (neu) starten.
#   scripts/deploy-merici-alle.sh
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env), schon gesetzte Umgebungsvariablen haben Vorrang:
#   MERICI_ALLE_HOST         SSH-Ziel (Alias aus ~/.ssh/config), z. B. synology
#   MERICI_ALLE_REMOTE_DIR   Ordner auf dem Host, z. B. /volume1/docker/merici
#   MERICI_ALLE_DOCKER       Docker-Aufruf auf dem Host (Vorgabe: „sudo -n /usr/local/bin/docker“ wie auf der Synology,
#                            auf einem Linux-Server mit Docker-Gruppe einfach „docker“)
#
# Einmalig auf dem Host MERICI_ALLE_REMOTE_DIR/.env anlegen (Vorlage apps/merici-alle/.env.example), mindestens
#   PUBLIC_URL=https://merici.meine-schule.de   (ohne Fach)
#   SESSION_SECRET=<openssl rand -hex 32>
# Fehlen MERICI_UID/MERICI_GID, trägt das Skript den Besitzer von data/ ein (Synology meist 1024 und 100), dazu
# MERICI_NAME=merici, falls nicht gesetzt. Den Port wählt MERICI_PORT (Vorgabe 8787), dorthin zeigt der Reverse-Proxy.
#
# Hochgeladen wird genau der letzte Commit (git archive), nie halbfertige Änderungen. .env und data/ auf dem Host bleiben
# unangetastet; vor dem Austausch werden alle Datenbanken nach backup/ kopiert (die letzten 30 bleiben).
set -euo pipefail

cd "$(dirname "$0")/.."
. scripts/deploy-env.sh
deploy_require MERICI_ALLE_HOST MERICI_ALLE_REMOTE_DIR
HOST="$MERICI_ALLE_HOST"
REMOTE_DIR="$MERICI_ALLE_REMOTE_DIR"
DOCKER="${MERICI_ALLE_DOCKER:-sudo -n /usr/local/bin/docker}"
APP=apps/merici-alle
FAECHER_APPS="apps/merici-mathe apps/merici-physik apps/merici-informatik apps/merici-musik"

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "⚠ Nicht committete Änderungen werden NICHT hochgeladen (es geht Commit $REV hoch)."
fi

echo "→ Prüfe SSH und Docker auf $HOST …"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || {
  echo "✗ Docker auf $HOST nicht erreichbar (Synology: sudo-Regel für Docker, siehe apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md, Schritt 4)." >&2; exit 1; }
remote "test -f '$REMOTE_DIR/.env'" || {
  echo "✗ $REMOTE_DIR/.env fehlt auf $HOST. Vorlage: apps/merici-alle/.env.example (siehe Kopf dieses Skripts)." >&2; exit 1; }
for pflicht in PUBLIC_URL SESSION_SECRET; do
  remote "grep -qE '^$pflicht=.+' '$REMOTE_DIR/.env'" || { echo "✗ $pflicht fehlt in $REMOTE_DIR/.env auf $HOST." >&2; exit 1; }
done

echo "→ Ergänze fehlende Werte in der .env und sichere die Datenbanken …"
# MERICI_UID/GID: Besitzer von data/ (der Container läuft als dieser Nutzer, sonst darf er die Datenbanken nicht schreiben)
remote "set -e; cd '$REMOTE_DIR'; mkdir -p data backup
  [ -z \"\$(tail -c 1 .env)\" ] || echo >> .env
  for kv in MERICI_NAME=merici MERICI_UID=\$(stat -c %u data) MERICI_GID=\$(stat -c %g data); do
    grep -q \"^\${kv%%=*}=\" .env || { printf '%s\\n' \"\$kv\" >> .env; echo \"  .env: \$kv ergänzt\"; }
  done
  stempel=\$(date +%Y%m%d-%H%M%S)
  for db in data/*.sqlite; do [ -f \"\$db\" ] && cp \"\$db\" \"backup/vor-deploy-\$stempel-\$(basename \"\$db\")\"; done
  ls -1t backup/vor-deploy-*.sqlite 2>/dev/null | tail -n +31 | xargs -r rm -f"
NAME="$(remote "grep -E '^MERICI_NAME=' '$REMOTE_DIR/.env' | tail -n 1 | cut -d= -f2-")"
NAME="${NAME:-merici}"

echo "→ Lade Commit $REV hoch …"
BUILD_JSON="{\"rev\":\"$REV\",\"commitAt\":\"$(git log -1 --format=%cI)\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"
# shellcheck disable=SC2086
git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" $FAECHER_APPS \
    ":(exclude)apps/merici-mathe/docs" ":(exclude)apps/merici-physik/docs" ":(exclude)apps/merici-informatik/docs" ":(exclude)apps/merici-musik/docs" \
  | remote "set -e; rm -rf '$REMOTE_DIR/app.new'; mkdir -p '$REMOTE_DIR/app.new'; tar xzf - -C '$REMOTE_DIR/app.new';
            for a in $FAECHER_APPS; do echo '$BUILD_JSON' > '$REMOTE_DIR/app.new/'\$a/build-info.json; done; rm -rf '$REMOTE_DIR/app'; mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'"

echo "→ Baue und starte $NAME (beim ersten Mal einige Minuten) …"
# Projektname = Containername: so kommen sich mehrere Installationen auf einem Host (z. B. Demo und Schule) nicht in die Quere
remote "cd '$REMOTE_DIR/app' && $DOCKER compose -p $NAME -f $APP/docker-compose.yml --env-file ../.env up -d --build --remove-orphans && $DOCKER image prune -f >/dev/null"

echo "→ Warte auf den Healthcheck …"
for _ in $(seq 1 60); do
  status=$(remote "$DOCKER inspect -f '{{.State.Health.Status}}' $NAME" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then
    echo "✓ $NAME läuft (Commit $REV)."
    remote "$DOCKER logs --tail 20 $NAME"
    # Einrichtungslinks (nur solange ein Fach noch kein Admin-Konto hat; nach einem Neustart gilt nur der neueste)
    links=$(remote "$DOCKER logs $NAME 2>&1 | grep 'einrichtung#token' | tail -n 3" || true)
    [ -z "$links" ] || { echo; echo "Noch ohne Admin-Konto (Link öffnen, Anmeldename je Fach verschieden wählen):"; echo "$links"; }
    exit 0
  fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
remote "$DOCKER logs --tail 60 $NAME" >&2
exit 1
