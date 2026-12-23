#!/usr/bin/env bash
# Probe des fertigen Images (CI-Job „Gemeinsamer Container“ in .github/workflows/check.yml, lokal genauso):
#   apps/merici-alle/probe-container.sh [image]      (Vorgabe: merici:probe; vorher bauen: docker build -f apps/merici-alle/Dockerfile -t merici:probe .)
#   1. leerer Datenordner: startet, alle Fächer antworten unter /<fach>/api/config, Stopp in unter 10 s, merici.sqlite mit Marke
#   2. alte Einzeldateien (echtes Schema, jede Tabelle gefüllt, -wal, eigenes Geheimnis je Fach): einmalige Übernahme beim Start,
#      danach dieselben Proben; die Originale bleiben Byte-gleich
#   3. Neustart auf der übernommenen Datei: läuft ohne neue Übernahme
# Braucht Docker und „npm ci“ im Repo (die Testdaten entstehen mit dem echten openDatabase jeder App).
set -euo pipefail
cd "$(dirname "$0")/../.."
BILD="${1:-merici:probe}"
ARBEIT="$(mktemp -d "${TMPDIR:-/tmp}/merici-probe.XXXXXX")"
NAME="merici-probe-$$"
PORT="${PROBE_PORT:-18787}"
FAECHER="mathe,physik,informatik,musik,deutsch,englisch,franzoesisch,spanisch,latein"
aufraeumen() { [ -n "${BEHALTEN:-}" ] && { echo "Arbeitsordner: $ARBEIT"; return; }; docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -rf "$ARBEIT"; }
trap aufraeumen EXIT
fehler() { echo "✗ $*" >&2; docker logs --tail 80 "$NAME" 2>&1 | sed 's/^/  | /' >&2 || true; exit 1; }

# FAECHER_NUR_ADMIN leer: hier wird geprüft, ob jedes Fach im Image läuft, die Sperre hat eigene Tests
starte() {
  local daten="$1"; shift
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  docker run -d --name "$NAME" --user "$(id -u):$(id -g)" -p "127.0.0.1:$PORT:8787" -v "$daten:/data" \
    -e PUBLIC_URL=http://localhost:$PORT -e FAECHER=$FAECHER -e FAECHER_NUR_ADMIN= -e TRUST_PROXY_HOPS=0 "$@" "$BILD" >/dev/null
  local t=$SECONDS stand
  while [ $(( SECONDS - t )) -lt 240 ]; do
    stand="$(curl -s -m 5 "http://127.0.0.1:$PORT/healthz" || true)"
    if curl -sf -m 5 -o /dev/null "http://127.0.0.1:$PORT/healthz"; then echo "  bereit nach $(( SECONDS - t )) s: $stand"; return 0; fi
    [ "$(docker inspect -f '{{.State.Running}}' "$NAME")" = true ] || fehler "Container beendet (Exit $(docker inspect -f '{{.State.ExitCode}}' "$NAME"))."
    sleep 2
  done
  fehler "nach 240 s nicht bereit (zuletzt: $stand)."
}
proben() {
  local f code
  for f in ${FAECHER//,/ }; do
    code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "http://127.0.0.1:$PORT/$f/api/config")"
    [ "$code" = 200 ] || fehler "/$f/api/config antwortet mit $code."
    code="$(curl -s -o /dev/null -m 10 -w '%{http_code}' "http://127.0.0.1:$PORT/$f/")"
    [ "$code" = 200 ] || fehler "/$f/ (Oberfläche) antwortet mit $code."
  done
  echo "  alle Fächer antworten (Schnittstelle und Oberfläche)"
}
stoppe() {
  local t=$SECONDS
  docker stop -t 20 "$NAME" >/dev/null
  local dauer=$(( SECONDS - t )) code
  code="$(docker inspect -f '{{.State.ExitCode}}' "$NAME")"
  [ "$dauer" -lt 10 ] || fehler "Stopp dauerte $dauer s."
  [ "$code" = 0 ] || fehler "Exit-Code $code nach dem Stopp."
  [ ! -s "$1/merici.sqlite-wal" ] || fehler "-wal nach dem Stopp nicht aufgeräumt."
  echo "  gestoppt in $dauer s, Exit 0, -wal aufgeräumt"
}
marke() {
  node -e '
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.argv[1], { readOnly: true });
    const a = db.prepare("PRAGMA application_id").get().application_id, v = db.prepare("PRAGMA user_version").get().user_version;
    const t = db.prepare("SELECT count(*) n FROM sqlite_master WHERE type = ? AND instr(name, ?) > 0").get("table", "__").n;
    if (a !== 0x4D455231 || t < 50) { console.error("Marke " + a + ", Tabellen " + t); process.exit(1); }
    console.log("  merici.sqlite: Marke ok, Layout " + v + ", " + t + " Fach-Tabellen");
  ' "$1/merici.sqlite" || fehler "merici.sqlite ohne Marke oder zu wenige Tabellen."
}

echo "→ 1. Leerer Datenordner"
mkdir -p "$ARBEIT/leer"
starte "$ARBEIT/leer"
proben
stoppe "$ARBEIT/leer"
marke "$ARBEIT/leer"

echo "→ 2. Alte Einzeldateien (Übernahme beim Start)"
mkdir -p "$ARBEIT/alt"
ENV_ARGS=()
for e in mathe:merici-mathe:mericimathe physik:merici-physik:angelektron informatik:merici-informatik:nutrotto musik:merici-musik:mericimusik; do
  IFS=: read -r fach app datei <<<"$e"
  ( cd "apps/$app" && SECRET="probe-$fach" MERICI_TEST_PRAEFIX="" npx tsx ../../packages/kern/server/tests/merge-fixture.ts "$ARBEIT/alt/$datei.sqlite" "$datei" >/dev/null )
  ENV_ARGS+=(-e "$(echo "$fach" | tr a-z A-Z)__SESSION_SECRET=probe-$fach")
done
( cd "$ARBEIT/alt" && sha256sum ./*.sqlite* 2>/dev/null || shasum -a 256 ./*.sqlite* ) > "$ARBEIT/vorher.sha"
starte "$ARBEIT/alt" "${ENV_ARGS[@]}"
protokoll="$(docker logs "$NAME" 2>&1)"   # erst lesen: grep -q in der Pipe gäbe mit pipefail SIGPIPE-Fehler
grep -q "Alte Einzeldateien gefunden" <<<"$protokoll" || fehler "Keine Übernahme im Protokoll."
proben
stoppe "$ARBEIT/alt"
marke "$ARBEIT/alt"
( cd "$ARBEIT/alt" && ( sha256sum -c "$ARBEIT/vorher.sha" 2>/dev/null || shasum -a 256 -c "$ARBEIT/vorher.sha" ) >/dev/null ) || fehler "Originale verändert."
echo "  Originale Byte-gleich"

echo "→ 3. Neustart auf der übernommenen Datei"
starte "$ARBEIT/alt" "${ENV_ARGS[@]}"
protokoll="$(docker logs "$NAME" 2>&1)"
! grep -q "Alte Einzeldateien gefunden" <<<"$protokoll" || fehler "Zweite Übernahme beim Neustart."
proben
stoppe "$ARBEIT/alt"

echo "✓ Image $BILD: leerer Start, Übernahme alter Dateien, Neustart, Stopp in Ordnung."
