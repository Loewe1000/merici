#!/usr/bin/env bash
# Testinstallation des gemeinsamen Containers (Testsystem) auf dem Schulserver, neben der Produktion, mit einer bereinigten Kopie der
# Produktionsdaten. Dünner Wrapper über scripts/deploy-merici-alle.sh nach dem Vorbild von scripts/deploy-demo.sh.
#   scripts/deploy-merici-test.sh [--trocken] [pruefen|bauen|kopie|starten|alles]     (ohne Angabe: alles = bauen, kopie, starten)
#
#   pruefen   nur die Schutzprüfungen gegen den Server (Marke, .env, Mount, Port, Limits), ändert nichts
#   bauen     Kandidaten-Image merici-test:kandidat bauen (der laufende Testcontainer bleibt)
#   kopie     im Kandidaten-Image „merici-daten testkopie“ auf data/merici.sqlite (docker run --rm, Netz aus), Prüfung „leer“,
#             Marke data/.testkopie-geprueft. Die Datei kommt von scripts/testkopie-holen.sh (mit data/.testkopie-ablauf)
#   starten   nur mit der Marke: Container tauschen, Healthcheck
# --trocken druckt jeden ssh- und docker-Aufruf und führt keinen aus.
#
# Schutz der Produktion (alles gegen den Server, nicht gegen lokale Dateien):
# - Die Umgebung wird geräumt (MERICI_*, SCHULSERVER_*, ANGELEKTRON_*, NUTROTTO_*, MUSIK_*, DEMO_*, DEPLOY_*), DEPLOY_ENV zeigt fest auf
#   deploy.test.env (gesucht im gemeinsamen Hauptordner des Repos, auch aus einem Worktree). Ohne die Datei bricht das Skript ab: sonst
#   füllte deploy-env.sh fehlende Werte aus deploy.local.env der Produktion auf.
# - Name immer merici-test, nie „merici“; kein Aufruf berührt einen Container namens merici (nur docker inspect und docker port);
#   Image-ID von merici vorher gleich nachher.
# - Vor jedem Schreibzugriff: Marke .testinstallation, .env mit MERICI_NAME=merici-test, MERICI_PORT, MERICI_CPUS, MERICI_MEM, KI_ANBIETER=aus,
#   ohne SMTP_HOST; Zielordner nicht der /data-Mount von merici; Port frei oder schon vom Testcontainer, nicht der von merici.
# - KEEP_BACKUPS=2 (jeder Deploy sichert die große Kopie), freier Platz vor Kopie und Bau, MERICI_ALLE_KI_NETZ leer.
#
# deploy.test.env (Vorlage: deploy.test.example.env): MERICI_TEST_HOST, MERICI_TEST_REMOTE_DIR, optional MERICI_TEST_DOCKER.
set -euo pipefail

TROCKEN=0; MODUS=""
for a in "$@"; do
  case "$a" in
    --trocken) TROCKEN=1 ;;
    pruefen|bauen|kopie|starten|alles) MODUS="$a" ;;
    *) echo "Aufruf: scripts/deploy-merici-test.sh [--trocken] [pruefen|bauen|kopie|starten|alles]" >&2; exit 2 ;;
  esac
done
MODUS="${MODUS:-alles}"

cd "$(dirname "$0")/.."
# Ordner der Einstellungen: der gemeinsame Hauptordner (ein Worktree hat deploy.test.env nicht), vor dem Räumen der Umgebung lesen
HAUPT="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"
ENV_ORDNER="${MERICI_TEST_ENV_ORDNER:-$HAUPT}"
SKRIPTE="$(pwd)/scripts"
# Umgebung räumen: schon exportierte Werte (Shell-Profil, direnv, ein vergessenes Test-Terminal) haben sonst Vorrang vor der Datei
for v in $(compgen -e | grep -E '^(MERICI_|SCHULSERVER_|ANGELEKTRON_|NUTROTTO_|MUSIK_|DEMO_|DEPLOY_|SCHRITTE$|SKIP_CHECK$|KEEP_BACKUPS$)' || true); do unset "$v"; done
export DEPLOY_ENV="$ENV_ORDNER/deploy.test.env"
if [ ! -f "$DEPLOY_ENV" ]; then
  echo "✗ $DEPLOY_ENV fehlt. Vorlage: deploy.test.example.env, kopieren nach deploy.test.env (nicht einchecken). Es wird nichts geändert." >&2
  exit 1
fi
export MERICI_TEST_DEPLOY=1 MERICI_NAME=merici-test MERICI_ALLE_KI_NETZ="" KEEP_BACKUPS=2
[ "$TROCKEN" = 0 ] || export MERICI_TROCKEN=1
. scripts/deploy-sperre.sh
. scripts/deploy-env.sh
deploy_require MERICI_TEST_HOST MERICI_TEST_REMOTE_DIR
case "$MERICI_TEST_REMOTE_DIR" in /*) ;; *) echo "✗ MERICI_TEST_REMOTE_DIR muss ein absoluter Pfad sein." >&2; exit 1 ;; esac
HOST="$MERICI_TEST_HOST"
REMOTE_DIR="${MERICI_TEST_REMOTE_DIR%/}"
DOCKER="${MERICI_TEST_DOCKER:-sudo -n /usr/local/bin/docker}"
NAME=merici-test
export MERICI_ALLE_HOST="$HOST" MERICI_ALLE_REMOTE_DIR="$REMOTE_DIR" MERICI_ALLE_DOCKER="$DOCKER"

# Eine austauschbare Stelle für jeden Zugriff auf den Server; im Trockenlauf wird nur gedruckt
remote() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes "$HOST" "$@"
}
# Zugriffe auf den Container „merici“ sind nur lesend und nur hier erlaubt (Negativtest in scripts/tests)
deploy_nur_main test   # beendet das Skript, wenn die Ausnahme-Bedingungen nicht alle gelten
echo "→ Testsystem $NAME auf $HOST, Ordner $REMOTE_DIR${MERICI_TROCKEN:+ (Trockenlauf)}"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || { echo "✗ Docker auf $HOST nicht erreichbar." >&2; exit 1; }
deploy_testmarke_pruefen "$REMOTE_DIR"
echo "✓ Schutzprüfungen in Ordnung."
[ "$MODUS" != pruefen ] || { deploy_testsystem_nachher; exit 0; }

# freier Platz: Kopie (dreifach: Kopie, Sicherung, Arbeitskopie) plus Image (zweifach: Kandidat und laufendes Image)
platz_pruefen() {
  local db_kb frei need image_mb="${MERICI_TEST_IMAGE_MB:-2500}"
  db_kb="$(remote "du -sk '$REMOTE_DIR/data' 2>/dev/null | cut -f1" | tr -d '\r\n ')"
  frei="$(remote "df -Pk '$REMOTE_DIR' | awk 'NR==2{print \$4}'" | tr -d '\r\n ')"
  [ "$TROCKEN" = 0 ] || { echo "  (Trockenlauf: Platzprüfung übersprungen)"; return 0; }
  need=$(( ${db_kb:-0} * 3 + image_mb * 1024 * 2 ))
  [ "${frei:-0}" -ge "$need" ] || { echo "✗ Zu wenig freier Platz in $REMOTE_DIR: ${frei:-?} kB frei, gebraucht etwa $need kB. Nichts geändert." >&2; exit 1; }
  echo "  Platz: ${frei} kB frei, gebraucht etwa $need kB."
}

case "$MODUS" in alles|bauen|kopie) platz_pruefen ;; esac

if [ "$MODUS" = alles ] || [ "$MODUS" = bauen ]; then
  echo "→ Baue Kandidat …"
  SCHRITTE=bauen "$SKRIPTE/deploy-merici-alle.sh"
fi

if [ "$MODUS" = alles ] || [ "$MODUS" = kopie ]; then
  echo "→ Bereinige die Kopie im Kandidaten-Image (ohne Netz, als Besitzer von data/) …"
  # Das Kommando steckt erst im neu gebauten Image. Läuft als Besitzer von data/, damit die Datei danach dem Testcontainer gehört.
  # Der Container hat keinen Namen und kein Netz; Frist-Datei (Eigner root, nur Host) und Datenbank kommen von testkopie-holen.sh.
  remote "set -e; cd '$REMOTE_DIR'
    [ -f data/merici.sqlite ] || { echo '✗ data/merici.sqlite fehlt (scripts/testkopie-holen.sh zuerst).' >&2; exit 1; }
    [ -f data/.testkopie-ablauf ] || { echo '✗ data/.testkopie-ablauf fehlt (scripts/testkopie-holen.sh setzt die Löschfrist).' >&2; exit 1; }
    $DOCKER image inspect $NAME:kandidat >/dev/null 2>&1 || { echo '✗ Kein Kandidat gebaut (erst bauen).' >&2; exit 1; }
    rm -f data/.testkopie-geprueft data/.testkopie-gestartet
    uid=\$(stat -c %u data); gid=\$(stat -c %g data)
    $DOCKER run --rm --network none -u \$uid:\$gid -v \"\$PWD/data:/data\" -e DATA_DIR=/data $NAME:kandidat node --import tsx /repo/packages/kern/scripts/merici-daten.ts testkopie --ordner /data
    $DOCKER run --rm --network none -u \$uid:\$gid -v \"\$PWD/data:/data\" -e DATA_DIR=/data $NAME:kandidat node --import tsx /repo/packages/kern/scripts/merici-daten.ts testkopie --pruefen --ordner /data
    printf '%s %s\\n' \"\$(sha256sum data/merici.sqlite | cut -d' ' -f1)\" \"\$(date -u +%Y-%m-%dT%H:%M:%SZ)\" > data/.testkopie-geprueft"
  echo "✓ Kopie bereinigt, Prüfung „leer“ in Ordnung, Marke gesetzt."
fi

if [ "$MODUS" = alles ] || [ "$MODUS" = starten ]; then
  echo "→ Starte das Testsystem …"
  SCHRITTE=starten "$SKRIPTE/deploy-merici-alle.sh"
fi
deploy_testsystem_nachher
