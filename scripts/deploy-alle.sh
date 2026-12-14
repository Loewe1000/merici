#!/usr/bin/env bash
# Alle Apps auf einmal deployen (oder eine Auswahl):
#   scripts/deploy-alle.sh                      Mathe, Physik, Informatik und Musik (Musik nur, wenn MUSIK_REMOTE_DIR
#                                               in deploy.local.env steht)
#   scripts/deploy-alle.sh mathe informatik      nur diese
# Die Deploys laufen parallel (Typprüfung, Sicherung, Hochladen); gebaut wird auf dem Server nacheinander (Sperre in
# scripts/deploy-app.sh). Jede Zeile trägt das Fach vorne, das vollständige Protokoll je App steht in einer Datei.
# Schalter wie bei deploy-app.sh: SKIP_CHECK=1, KEEP_BACKUPS=n. Nicht committete Änderungen: einmal hier nachfragen.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/deploy-sperre.sh
deploy_nur_main   # Produktion: nur der Stand von main (Ausnahme für das Testsystem gibt es hier nicht)

if [ $# -eq 0 ]; then
  set -- mathe physik informatik
  # Musik erst dabei, wenn sie auf dem Server eingerichtet ist (Ordner und Adresse in deploy.local.env)
  ( . scripts/deploy-env.sh >/dev/null 2>&1 && [ -n "${MUSIK_REMOTE_DIR:-}" ] ) && set -- "$@" musik
fi
APPS=()
for app in "$@"; do
  case "$app" in mathe|physik|informatik|musik) ;; *) echo "Unbekannte App: $app (mathe, physik, informatik, musik)" >&2; exit 2 ;; esac
  case " ${APPS[*]:-} " in *" $app "*) continue ;; esac   # doppelt genannt: nur einmal
  APPS+=("$app")
done

REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ] && [ "${ALLOW_DIRTY:-}" != "1" ]; then
  echo "⚠ Im Arbeitsordner gibt es nicht committete Änderungen. Sie werden NICHT hochgeladen (es geht Commit $REV hoch)."
  printf "  Trotzdem deployen? [j/N] "
  read -r answer
  case "$answer" in j|J|ja|Ja) ;; *) echo "Abgebrochen."; exit 1 ;; esac
fi
export ALLOW_DIRTY=1

label() { case "$1" in mathe) echo "Mathe" ;; physik) echo "Physik" ;; informatik) echo "Informatik" ;; musik) echo "Musik" ;; esac; }
LOG_DIR="$(mktemp -d "${TMPDIR:-/tmp}/deploy-alle.XXXXXX")"
T0=$SECONDS
PIDS=""   # macOS bringt bash 3.2 mit: keine assoziativen Arrays
# Hintergrund-Jobs ignorieren Strg-C in Skripten: beim Abbrechen alle Deploys samt Kindprozessen beenden
kill_tree() { local child; for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done; kill "$1" 2>/dev/null || true; }
trap 'echo; echo "Abgebrochen, beende alle Deploys …" >&2; for pid in $PIDS; do kill_tree "$pid"; done; exit 130' INT TERM
for app in "${APPS[@]}"; do
  tag="$(label "$app")"
  ( scripts/deploy-app.sh "$app" 2>&1 | tee "$LOG_DIR/$app.log" | sed -l "s/^/[$tag] /" ) &
  PIDS="$PIDS $!"
done
for pid in $PIDS; do wait "$pid" || true; done

echo
echo "Fertig nach $(( SECONDS - T0 )) s. Protokolle: $LOG_DIR"
ok=1
for app in "${APPS[@]}"; do
  # Erfolg erkennt man an der Schlusszeile von deploy-app.sh (der Rückgabewert geht in der Pipe verloren)
  if grep -q "^✓ .* läuft (" "$LOG_DIR/$app.log"; then echo "  ✓ $(label "$app")"
  else echo "  ✗ $(label "$app"): fehlgeschlagen (siehe $LOG_DIR/$app.log)"; ok=0; fi
done
[ "$ok" = 1 ]
