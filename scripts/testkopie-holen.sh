#!/usr/bin/env bash
# Holt eine Kopie der Produktionsdaten (merici.sqlite) in den Ordner der Testinstallation auf demselben Server.
# Das ist der EINZIGE Schritt, der die Produktion berührt, und das EINZIGE Skript, das Produktionswerte (Server, Ordner) aus
# deploy.local.env liest (scripts/deploy-merici-test.sh kennt sie nie). Es ändert in der Produktion nichts: gelesen wird per
# sqlite3 .backup auf dem Host (stimmig auch im laufenden Betrieb, nur lesend), geschrieben wird nur in den Testordner.
#   scripts/testkopie-holen.sh --zustimmung [--trocken] [--zeitfenster-ignorieren] [--mit-exec]
#
#   --zustimmung   ohne dieses Wort läuft nichts (die ausdrückliche Zustimmung der Betreiberin oder des Betreibers zu jedem Lauf auf Produktionsdaten)
#   --trocken      druckt jeden Befehl, der auf dem Server laufen würde, führt keinen aus (auch kein ssh)
#   --zeitfenster-ignorieren  Lauf auch in der Schulzeit (Mo bis Fr 07:00 bis 16:30 Berliner Zeit) oder 00:30 bis 02:30 UTC (Deploy, Sicherung)
#   --mit-exec     nur wenn der Host kein sqlite3 hat: statt dessen „merici-daten sichern“ im Produktionscontainer (die eine Ausnahme von
#                  „kein Kommando gegen merici“; schreibt eine Datei in den Produktionsordner data/, die danach in den Testordner wandert)
#
# Ablauf auf dem Server (ein ssh-Aufruf, unter derselben flock-Sperre wie Sicherung und Deploy):
#   1. Marke .testinstallation, .env mit merici-test und Port im Testordner prüfen (wie der Wrapper)
#   2. Testcontainer anhalten (docker stop, docker update --restart=no), alte Datenbank samt -wal und -shm aus dem Testordner räumen
#   3. Kopie nach <Testordner>/data/.testkopie-entsteht.sqlite, integrity_check, dann umbenennen in merici.sqlite
#   4. Besitzer wie data/ (chown), Löschfrist data/.testkopie-ablauf (Eigner root, Modus 0444, 14 Tage), Marken .testkopie-geprueft
#      und .testkopie-gestartet entfernen (die Kopie ist wieder ungeprüft)
# Danach: scripts/deploy-merici-test.sh kopie (bereinigt und prüft im Kandidaten-Image), dann starten.
# Die Löschfrist erzwingt scripts/server/testkopie-ablauf.sh (cron) und der Container selbst (Start und Healthcheck).
set -euo pipefail

ZUSTIMMUNG=0; TROCKEN=0; ZEIT=0; EXEC=0
for a in "$@"; do
  case "$a" in
    --zustimmung) ZUSTIMMUNG=1 ;; --trocken) TROCKEN=1 ;; --zeitfenster-ignorieren) ZEIT=1 ;; --mit-exec) EXEC=1 ;;
    *) echo "Aufruf: scripts/testkopie-holen.sh --zustimmung [--trocken] [--zeitfenster-ignorieren] [--mit-exec]" >&2; exit 2 ;;
  esac
done
[ "$ZUSTIMMUNG" = 1 ] || { echo "✗ Ohne --zustimmung läuft nichts: der Lauf liest Produktionsdaten (mit --trocken zum Ansehen: --zustimmung --trocken)." >&2; exit 2; }

cd "$(dirname "$0")/.."
HAUPT="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"
ENV_ORDNER="${MERICI_TEST_ENV_ORDNER:-$HAUPT}"
PROD_ENV="${MERICI_TESTKOPIE_PROD_ENV:-$HAUPT/deploy.local.env}"
TEST_ENV="$ENV_ORDNER/deploy.test.env"

# Einzelnen Wert aus einer Einstellungsdatei lesen (ohne sie zu laden: nichts gelangt in die Umgebung)
env_wert() { grep -E "^$2=" "$1" 2>/dev/null | tail -n 1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' || true; }

[ -f "$PROD_ENV" ] || { echo "✗ $PROD_ENV fehlt (Produktionseinstellungen, nur dieses Skript liest sie)." >&2; exit 1; }
[ -f "$TEST_ENV" ] || { echo "✗ $TEST_ENV fehlt (Vorlage: deploy.test.example.env)." >&2; exit 1; }
PROD_HOST="$(env_wert "$PROD_ENV" SCHULSERVER_HOST)"
PROD_DIR="$(env_wert "$PROD_ENV" MERICI_GESAMT_REMOTE_DIR)"
TEST_HOST="$(env_wert "$TEST_ENV" MERICI_TEST_HOST)"
TEST_DIR="$(env_wert "$TEST_ENV" MERICI_TEST_REMOTE_DIR)"; TEST_DIR="${TEST_DIR%/}"
TAGE="${MERICI_TESTKOPIE_TAGE:-14}"
for v in PROD_HOST PROD_DIR TEST_HOST TEST_DIR; do [ -n "${!v}" ] || { echo "✗ $v nicht gesetzt (SCHULSERVER_HOST und MERICI_GESAMT_REMOTE_DIR in deploy.local.env, MERICI_TEST_HOST und MERICI_TEST_REMOTE_DIR in deploy.test.env)." >&2; exit 1; }; done
[ "$PROD_HOST" = "$TEST_HOST" ] || { echo "✗ Produktion ($PROD_HOST) und Testsystem ($TEST_HOST) liegen nicht auf demselben Server: die Kopie läuft nur dort." >&2; exit 1; }
case "$TEST_DIR" in /*) ;; *) echo "✗ MERICI_TEST_REMOTE_DIR muss ein absoluter Pfad sein." >&2; exit 1 ;; esac
case "$PROD_DIR" in /*) ;; *) echo "✗ MERICI_GESAMT_REMOTE_DIR muss ein absoluter Pfad sein." >&2; exit 1 ;; esac
[ "${PROD_DIR%/}" != "$TEST_DIR" ] || { echo "✗ Testordner und Produktionsordner sind derselbe: Abbruch." >&2; exit 1; }
HOST="$PROD_HOST"
DOCKER="$(env_wert "$TEST_ENV" MERICI_TEST_DOCKER)"; DOCKER="${DOCKER:-docker}"

# Zeitfenster: nicht in der Schulzeit und nicht, wenn Sicherung oder Nacht-Deploy laufen
if [ "$ZEIT" = 0 ] && [ "$TROCKEN" = 0 ]; then
  wt_zeit="$(TZ=Europe/Berlin date +%u%H%M)"; utc="$(date -u +%H%M)"
  tag="${wt_zeit:0:1}"; uhr="${wt_zeit:1:4}"
  if [ "$tag" -le 5 ] && [ "$uhr" -ge 0700 ] && [ "$uhr" -le 1630 ]; then echo "✗ Schulzeit (Mo bis Fr 07:00 bis 16:30): bitte danach, oder mit --zeitfenster-ignorieren." >&2; exit 1; fi
  if [ "$utc" -ge 0030 ] && [ "$utc" -le 0230 ]; then echo "✗ 00:30 bis 02:30 UTC läuft der nächtliche Deploy (löscht Dateien im Datenordner): bitte später." >&2; exit 1; fi
fi

remote() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes "$HOST" "$@"
}

echo "→ Testkopie: Produktion $PROD_DIR/data → Test $TEST_DIR/data auf $HOST"; [ "$TROCKEN" = 0 ] || echo "  (Trockenlauf: nichts wird ausgeführt)"
# Lesend gegen den Produktionscontainer: nur Auskunft, ob er läuft (docker inspect)
remote "$DOCKER inspect merici --format '{{.State.Running}}' 2>/dev/null || true" >/dev/null

STEMPEL="$(date -u +%Y%m%d-%H%M%S)"
if [ "$EXEC" = 1 ]; then
  QUELLE_BEFEHL="$DOCKER exec merici node --import tsx /repo/packages/kern/scripts/merici-daten.ts sichern --ziel /data/.testkopie-$STEMPEL.sqlite >/dev/null
    mv '$PROD_DIR/data/.testkopie-$STEMPEL.sqlite' \"\$TMP\""
else
  QUELLE_BEFEHL="command -v sqlite3 >/dev/null || { echo '✗ sqlite3 fehlt auf dem Host (dann --mit-exec).' >&2; exit 1; }
    sqlite3 '$PROD_DIR/data/merici.sqlite' '.timeout 20000' \".backup '\$TMP'\"
    [ \"\$(sqlite3 \"\$TMP\" 'PRAGMA integrity_check;' | head -n 1)\" = ok ] || { echo '✗ Kopie ist beschädigt.' >&2; rm -f \"\$TMP\"; exit 1; }"
fi

remote "set -e
  # Testordner: nur eine Testinstallation (wie scripts/deploy-merici-test.sh)
  test -f '$TEST_DIR/.testinstallation' || { echo '✗ $TEST_DIR trägt keine Marke .testinstallation.' >&2; exit 1; }
  grep -qxE 'MERICI_NAME=merici-test' '$TEST_DIR/.env' || { echo '✗ $TEST_DIR/.env hat nicht MERICI_NAME=merici-test.' >&2; exit 1; }
  [ \"\$(readlink -f '$TEST_DIR')\" != \"\$(readlink -f '$PROD_DIR')\" ] || { echo '✗ Testordner gleich Produktionsordner.' >&2; exit 1; }
  test -f '$PROD_DIR/data/merici.sqlite' || { echo '✗ Keine Produktionsdatenbank $PROD_DIR/data/merici.sqlite.' >&2; exit 1; }
  mkdir -p '$TEST_DIR/data'
  if command -v flock >/dev/null 2>&1 && { [ -w /run ] || [ -w /run/schulplattform-backup.lock ]; }; then exec 7>>/run/schulplattform-backup.lock; flock -w 900 7; fi
  TMP='$TEST_DIR/data/.testkopie-entsteht.sqlite'
  rm -f \"\$TMP\" \"\$TMP-wal\" \"\$TMP-shm\"
  # Testcontainer anhalten, bevor seine Datei ersetzt wird (und nicht von selbst wieder starten)
  $DOCKER stop merici-test >/dev/null 2>&1 || true
  $DOCKER update --restart=no merici-test >/dev/null 2>&1 || true
  $QUELLE_BEFEHL
  cd '$TEST_DIR/data'
  rm -f merici.sqlite merici.sqlite-wal merici.sqlite-shm .testkopie-geprueft .testkopie-gestartet .testkopie-ablauf
  mv \"\$TMP\" merici.sqlite
  chown \$(stat -c %u:%g .) merici.sqlite
  chmod 600 merici.sqlite
  # Löschfrist: gehört root und ist nur lesbar, der Containernutzer kann sie weder ändern noch verlängern
  date -u -d '+$TAGE days' +%F > .testkopie-ablauf
  chown root:root .testkopie-ablauf; chmod 0444 .testkopie-ablauf
  echo \"Kopie liegt in \$PWD, Löschfrist \$(cat .testkopie-ablauf).\""
echo "✓ Kopie im Testordner. Weiter: scripts/deploy-merici-test.sh kopie (bereinigen, prüfen), dann starten."
echo "  Der Cron-Auftrag scripts/server/testkopie-ablauf.sh löscht die Kopie nach der Frist (Einrichtung: Kopf dieser Datei dort)."
