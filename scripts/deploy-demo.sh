#!/usr/bin/env bash
# Deploy der Demo-Instanz (alle Fächer in einem Container, apps/merici-alle, mit Einladungscodes) auf eine Synology oder einen
# anderen Docker-Host per SSH. Mathe unter …/mathe/, Physik unter …/physik/, Informatik unter …/informatik/, Musik (mit FAECHER=…,musik) unter …/musik/.
#   scripts/deploy-demo.sh
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env):
#   DEMO_HOST         SSH-Ziel (Alias aus ~/.ssh/config), z. B. synology
#   DEMO_REMOTE_DIR   Ordner auf dem Host, z. B. /volume1/docker/merici-demo
#   DEMO_DOCKER       Docker-Aufruf auf dem Host (Vorgabe: „sudo -n /usr/local/bin/docker“ wie auf der Synology)
#
# Die Demo ist eine Installation des gemeinsamen Containers: Hochladen, Sicherung, Bau und Healthcheck übernimmt
# scripts/deploy-merici-alle.sh, hier kommen nur die Besonderheiten der Demo dazu (Name, Port, alte Mathe-Datenbank).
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
NAME=merici-demo

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

echo "→ Prüfe SSH und Docker auf $HOST …"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || {
  echo "✗ Docker auf $HOST nicht erreichbar (Synology: sudo-Regel für Docker, siehe apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md)." >&2; exit 1; }
remote "test -f '$REMOTE_DIR/.env'" || { echo "✗ $REMOTE_DIR/.env fehlt auf $HOST (siehe Kopf dieses Skripts)." >&2; exit 1; }

# Einmalig in der .env ergänzen: Mathe behält die Datenbank der früheren Einzel-Demo; Name, Port und Besitzer für
# apps/merici-alle/docker-compose.yml aus den bisherigen DEMO_-Werten (Variablen vor sudo kämen bei Docker nicht an)
remote "set -e; cd '$REMOTE_DIR'; wert() { v=\$(grep -E \"^\$1=\" .env | tail -n 1 | cut -d= -f2-); echo \"\${v:-\$2}\"; }
  [ -z \"\$(tail -c 1 .env)\" ] || echo >> .env
  for kv in MATHE__DATABASE_PATH=/data/$NAME.sqlite MERICI_NAME=$NAME MERICI_PORT=\$(wert DEMO_PORT 8790) MERICI_UID=\$(wert DEMO_UID 1000) MERICI_GID=\$(wert DEMO_GID 1000); do
    grep -q \"^\${kv%%=*}=\" .env || printf '%s\\n' \"\$kv\" >> .env
  done"
# Die Demo läuft als Gesamtdatei mit allen Fächern und Einladungscodes, aber ohne gemeinsames Konto: KONTO_SCHICHT=aus ausdrücklich
# (ein Merkmal der Umgebung, nicht „Einzeldatei“). Ein früher eingetragener anderer Wert wird ersetzt, die Datei bleibt dieselbe (Besitzer, Rechte).
remote "set -e; cd '$REMOTE_DIR'; grep -v '^KONTO_SCHICHT=' .env > .env.neu || true; echo 'KONTO_SCHICHT=aus' >> .env.neu; cat .env.neu > .env; rm -f .env.neu"

# Der Rest (Sicherung, Hochladen, Bauen, Healthcheck) wie bei jeder Installation des gemeinsamen Containers
MERICI_ALLE_HOST="$HOST" MERICI_ALLE_REMOTE_DIR="$REMOTE_DIR" MERICI_ALLE_DOCKER="$DOCKER" exec scripts/deploy-merici-alle.sh
