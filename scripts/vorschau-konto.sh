#!/usr/bin/env bash
# Lokale Vorschau der einheitlichen Anmeldung mit erfundenen Daten (nur 127.0.0.1, kein Netz nach außen, kein Server, nichts echtes).
#   scripts/vorschau-konto.sh start [--ohne-bau] [--behalten]   baut die vier App-Oberflächen (wenn nötig), erzeugt die Daten, startet alles
#   scripts/vorschau-konto.sh stop                             beendet, was start gestartet hat
#   scripts/vorschau-konto.sh status                           zeigt, ob die Vorschau läuft
# Umgebung: VORSCHAU_ORDNER (Standard: <tmp>/merici-vorschau-konto), VORSCHAU_PORT (Standard 8790; belegt bis +20, siehe vorschau-konto-start.ts).
# Ablauf: Daten per vorschau-konto-daten.ts, Anmeldeanbieter nur für die Vorschau (packages/kern/scripts/vorschau-konto-start.ts), echter Verteiler.
# Bilder: node scripts/vorschau-bilder.mjs --ziel <ordner>
set -euo pipefail
WURZEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORDNER="${VORSCHAU_ORDNER:-${TMPDIR:-/tmp}/merici-vorschau-konto}"
export VORSCHAU_ORDNER="$ORDNER"
PIDDATEI="$ORDNER/vorschau.pid"
FAECHER=(mathe physik informatik musik)

laeuft() { [ -f "$PIDDATEI" ] && kill -0 "$(cat "$PIDDATEI")" 2>/dev/null; }

bauen() {
  echo "[vorschau] baue die Oberflächen der vier Apps ..."
  local pids=() f
  for f in "${FAECHER[@]}"; do
    # Wie das Docker-Image: „Fach wechseln“ führt zur Startseite des Verteilers
    ( cd "$WURZEL/apps/merici-$f" && VITE_START_URL=../ npx vite build >"$ORDNER/bau-$f.log" 2>&1 ) &
    pids+=($!)
  done
  for p in "${pids[@]}"; do wait "$p" || { echo "[vorschau] Bau fehlgeschlagen, siehe $ORDNER/bau-*.log" >&2; exit 1; }; done
}

case "${1:-}" in
  start)
    if laeuft; then echo "[vorschau] läuft schon (PID $(cat "$PIDDATEI")). Zuerst: $0 stop"; exit 0; fi
    mkdir -p "$ORDNER"
    ohne_bau=0; weiter=()
    for a in "${@:2}"; do if [ "$a" = "--ohne-bau" ]; then ohne_bau=1; else weiter+=("$a"); fi; done
    [ "$ohne_bau" = 1 ] || bauen
    rm -f "$ORDNER/bereit.json"
    nohup "$WURZEL/node_modules/.bin/tsx" "$WURZEL/packages/kern/scripts/vorschau-konto-start.ts" ${weiter[@]+"${weiter[@]}"} >"$ORDNER/start.log" 2>&1 &
    echo $! >"$PIDDATEI"
    for _ in $(seq 1 600); do
      [ -f "$ORDNER/bereit.json" ] && { cat "$ORDNER/start.log" | grep -v Warning | grep -v trace-warn; echo "[vorschau] PID $(cat "$PIDDATEI"), Ordner $ORDNER"; exit 0; }
      kill -0 "$(cat "$PIDDATEI")" 2>/dev/null || { echo "[vorschau] Start fehlgeschlagen:" >&2; cat "$ORDNER/start.log" >&2; rm -f "$PIDDATEI"; exit 1; }
      sleep 0.5
    done
    echo "[vorschau] Start dauert zu lange, siehe $ORDNER/start.log" >&2; exit 1
    ;;
  stop)
    if laeuft; then
      pid="$(cat "$PIDDATEI")"; kill "$pid" 2>/dev/null || true
      for _ in $(seq 1 40); do kill -0 "$pid" 2>/dev/null || break; sleep 0.25; done
      kill -0 "$pid" 2>/dev/null && kill -9 "$pid" 2>/dev/null || true
      echo "[vorschau] beendet"
    else echo "[vorschau] läuft nicht"; fi
    rm -f "$PIDDATEI" "$ORDNER/bereit.json"
    ;;
  status)
    if laeuft && [ -f "$ORDNER/bereit.json" ]; then cat "$ORDNER/bereit.json"; else echo "[vorschau] läuft nicht"; exit 1; fi
    ;;
  *) sed -n 2,8p "$0"; exit 2 ;;
esac
