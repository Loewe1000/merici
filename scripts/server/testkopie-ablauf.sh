#!/bin/bash
#
# Erzwingt die Löschfrist der Testkopie (Testsystem) auf dem Server. Der EIGNER der Frist ist dieses Skript, nicht der Container und
# nicht ein Mensch, der daran denken muss: es läuft stündlich per cron als root und löscht eine Testkopie nach Ablauf.
# Liegt auf dem Server unter /srv/testkopie-ablauf.sh (Vorlage der Cron-Datei: testkopie-ablauf.cron neben diesem Skript).
#
#   testkopie-ablauf.sh               prüft alle Testordner und löscht abgelaufene Kopien
#   testkopie-ablauf.sh --probelauf   zeigt nur, was passieren würde
#
# Einstellungen (optional) in /srv/testkopie-ablauf.env:  TEST_DIRS="/srv/docker/merici-test"   DOCKER=docker
#
# Je Testordner (nur mit Marke .testinstallation und MERICI_NAME=merici-test in der .env, sonst wird nichts angefasst):
#   - gibt es data/.testkopie-ablauf nicht: nichts zu tun
#   - Frist nicht erreicht: nichts zu tun
#   - Frist vorbei (oder Inhalt kein Datum): Container merici-test anhalten (docker stop) und ohne Neustart stellen
#     (docker update --restart=no), dann data/ leeren, backup/ (Sicherungen vor jedem Deploy enthalten Kopien) und app.vorher löschen.
#     data/.testkopie-ablauf bleibt (Eigner root): auch ein später gestarteter Container sieht die abgelaufene Frist und startet nicht.
# Das Skript kennt nur den Container merici-test, nie „merici“ (Test: scripts/tests/deploy-testsystem.test.mjs).
# Eine flock-Sperre verhindert, dass es mit testkopie-holen.sh oder einem Deploy zusammenläuft.

set -u
umask 077

CONF=/srv/testkopie-ablauf.env
[ -f "$CONF" ] && . "$CONF"
TEST_DIRS="${TEST_DIRS:-/srv/docker/merici-test}"
DOCKER="${DOCKER:-docker}"
PROBE=0; [ "${1:-}" = "--probelauf" ] && PROBE=1
LOCK="${TESTKOPIE_LOCK:-/run/testkopie-ablauf.lock}"

if command -v flock >/dev/null 2>&1 && { [ -w "$(dirname "$LOCK")" ] || [ -w "$LOCK" ]; }; then exec 8>>"$LOCK"; flock -w 600 8; fi

heute="$(date -u +%F)"; jetzt="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

abgelaufen() {   # $1 = Inhalt der Datei; 0 = abgelaufen (oder unlesbar), 1 = noch gültig
  local t="$1"
  if [[ "$t" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then [[ "$heute" > "$t" ]]; return; fi
  if [[ "$t" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]]; then [[ "$jetzt" > "$t" ]]; return; fi
  return 0
}

fehler=0
for dir in $TEST_DIRS; do
  dir="${dir%/}"
  datei="$dir/data/.testkopie-ablauf"
  [ -f "$datei" ] || continue
  if [ ! -f "$dir/.testinstallation" ] || ! grep -qxE 'MERICI_NAME=merici-test' "$dir/.env" 2>/dev/null; then
    echo "$(date -u +%FT%TZ) ✗ $dir ist keine Testinstallation (Marke oder MERICI_NAME fehlt): nichts angefasst." >&2; fehler=1; continue
  fi
  inhalt="$(tr -d ' \r\n\t' < "$datei" 2>/dev/null || true)"
  abgelaufen "$inhalt" || continue
  if [ "$PROBE" = 1 ]; then
    echo "Probelauf: $dir abgelaufen (${inhalt:-leer}): würde merici-test anhalten und data/, backup/, app.vorher löschen."; continue
  fi
  echo "$(date -u +%FT%TZ) $dir: Frist abgelaufen (${inhalt:-leer}), lösche die Testkopie."
  $DOCKER stop merici-test >/dev/null 2>&1 || true
  $DOCKER update --restart=no merici-test >/dev/null 2>&1 || true
  # data/ leeren, nur die Frist-Datei bleibt; backup/ und app.vorher enthalten ebenfalls Kopien der Daten
  find "$dir/data" -mindepth 1 -maxdepth 1 ! -name .testkopie-ablauf -exec rm -rf {} + || fehler=1
  rm -rf "$dir/backup" "$dir/app.vorher" "$dir/app.new" || fehler=1
  echo "$(date -u +%FT%TZ) $dir: gelöscht."
done
exit "$fehler"
