#!/usr/bin/env bash
# Deploy der Werbeseite (website/) als nginx-Container auf eine Synology oder einen anderen Docker-Host per SSH.
#   scripts/deploy-website.sh
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env):
#   WEB_HOST         SSH-Ziel (Alias aus ~/.ssh/config)
#   WEB_REMOTE_DIR   Ordner auf dem Host, z. B. /volume1/docker/merici-web
#   WEB_DOCKER       Docker-Aufruf auf dem Host (Vorgabe: „sudo -n /usr/local/bin/docker“ wie auf der Synology)
#   WEB_PORT         lokaler Port für den Reverse Proxy (Vorgabe 8791)
#
# Hochgeladen wird genau der letzte Commit. Impressum und Datenschutz liegen nur auf dem Host in
# WEB_REMOTE_DIR/rechtliches/ und werden beim ersten Deploy aus website/vorlagen/ angelegt; dort NAME, Anschrift
# und KONTAKT eintragen. Sie werden danach nie überschrieben.
set -euo pipefail

cd "$(dirname "$0")/.."
. scripts/deploy-env.sh
deploy_require WEB_HOST WEB_REMOTE_DIR
HOST="$WEB_HOST"
REMOTE_DIR="$WEB_REMOTE_DIR"
DOCKER="${WEB_DOCKER:-sudo -n /usr/local/bin/docker}"
PORT="${WEB_PORT:-8791}"
NAME=merici-web

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no -- website)" ]; then
  echo "⚠ Nicht committete Änderungen in website/ werden NICHT hochgeladen (es geht Commit $REV hoch)."
fi

echo "→ Prüfe SSH und Docker auf $HOST …"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || { echo "✗ Docker auf $HOST nicht erreichbar." >&2; exit 1; }

echo "→ Lade Commit $REV hoch …"
git archive --format=tar.gz HEAD:website | remote "set -e; rm -rf '$REMOTE_DIR/site.new'; mkdir -p '$REMOTE_DIR/site.new' '$REMOTE_DIR/rechtliches';
  tar xzf - -C '$REMOTE_DIR/site.new';
  for f in impressum datenschutz; do [ -f '$REMOTE_DIR/rechtliches/'\$f.html ] || cp '$REMOTE_DIR/site.new/vorlagen/'\$f.html '$REMOTE_DIR/rechtliches/'; done;
  rm -rf '$REMOTE_DIR/site.new/vorlagen' '$REMOTE_DIR/site'; mv '$REMOTE_DIR/site.new' '$REMOTE_DIR/site'"

echo "→ Starte den Container …"
remote "cd '$REMOTE_DIR/site' && WEB_PORT=$PORT $DOCKER compose -p $NAME up -d --force-recreate"

for _ in $(seq 1 20); do
  status=$(remote "$DOCKER inspect -f '{{.State.Health.Status}}' $NAME" 2>/dev/null || true)
  if [ "$status" = "healthy" ]; then
    echo "✓ Werbeseite läuft (Commit $REV) auf 127.0.0.1:$PORT."
    remote "grep -l 'NAME\|KONTAKT' '$REMOTE_DIR'/rechtliches/*.html 2>/dev/null | sed 's/^/⚠ Platzhalter noch nicht ausgefüllt: /'" || true
    exit 0
  fi
  sleep 3
done
echo "✗ Container ist nicht gesund geworden. Logs:" >&2
remote "$DOCKER logs --tail 40 $NAME" >&2
exit 1
