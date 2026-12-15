#!/usr/bin/env bash
# Der gemeinsame Merici-Container auf dem eigenen Server (eine Adresse mit Pfaden /mathe, /physik, …, ein Prozess,
# eine Datei merici.sqlite) statt der einzelnen Fach-Container.
#
#   scripts/deploy-merici.sh pruefen     nur nachsehen, ob die Umstellung gehen würde (ändert nichts)
#   scripts/deploy-merici.sh umstellen   einmalig: einzelne Fach-Container → gemeinsamer Container (Ablauf unten)
#   scripts/deploy-merici.sh             Update des gemeinsamen Containers (nach der Umstellung, wie deploy-app.sh)
#   scripts/deploy-merici.sh zurueck     Rückweg: gemeinsamen Container stoppen, die alten Fach-Container wieder starten
#   scripts/deploy-merici.sh konten [--trocken] [--tty] <pruefen|live|stillstand> [befehl …]
#                                        Konto-Werkzeuge (merici-daten konten-*) gegen den laufenden Container oder im Stillstand aller Fächer,
#                                        mit Schutzprüfungen und ausdrücklicher Zustimmung (Ablauf im Kopf von scripts/konten-produktion.sh)
#   scripts/deploy-merici.sh neu-anlegen [--trocken]
#                                        Rückfall in Minuten nach einer Änderung der .env (z. B. KONTO_SITZUNG=aus): sichern, Container ohne Bau
#                                        neu anlegen (docker compose … up -d --no-build), Probe je Fach; mit Zustimmung „merici“
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env):
#   SCHULSERVER_HOST                         SSH-Ziel (wie für deploy-app.sh)
#   MERICI_GESAMT_REMOTE_DIR                 neuer Ordner auf dem Server, z. B. /srv/docker/merici
#   MERICI_GESAMT_PUBLIC_URL                 neue Adresse ohne Fach, z. B. https://merici.meine-schule.example
#   MERICI_GESAMT_PORT                       Port auf dem Server (nur lokal, dorthin zeigt der Reverse-Proxy); frei wählen,
#                                            darf keiner der alten Container belegen
#   MERICI_REMOTE_DIR, ANGELEKTRON_REMOTE_DIR, NUTROTTO_REMOTE_DIR, [MUSIK_REMOTE_DIR]
#                                            die alten Ordner (Quelle der Übernahme); jeder gesetzte muss auf dem Server existieren
#   ANGELEKTRON_KI_NETZ                      optional: Docker-Netz der KI-Schnittstelle (Physik-Freitext)
#
# Ablauf von „umstellen“ (Datenverlust ausgeschlossen: die alten Datenbanken werden nie verändert, nur kopiert):
#   1. Prüfen: alte Ordner, Datenbanken, .env, Port frei, neuer Ordner noch leer.
#   2. Neue .env aus den alten zusammenführen (apps/merici-alle/env-zusammenfuehren.mjs; Gleiches einmal, Abweichendes je Fach,
#      SESSION_SECRET immer je Fach). Ausgegeben werden nur Namen, nie Werte.
#   3. Code hochladen, Kandidat bauen, Typprüfung (die alten Container laufen dabei weiter).
#   4. Alte Container stoppen (Neustart-Regel aus), STILLGELEGT in ihre Ordner (deploy-app.sh und der Nacht-Deploy halten dann an).
#   5. Datenbanken samt -wal/-shm in den neuen Ordner kopieren, jede Datei per SHA-256 verglichen.
#   6. merici-daten zusammenfuehren: jede Tabelle Hash-gleich nachgewiesen, Geheimnisprobe je Fach, sonst kein merici.sqlite.
#   7. Gemeinsamen Container starten, warten bis alle Fächer antworten.
#   Schlägt ab Schritt 4 etwas fehl, laufen die alten Container automatisch wieder (neue .env und Kopien werden beiseitegelegt);
#   in Schritt 2 und 3 wird nur die neue .env beiseitegelegt. Das gilt auch bei Strg-C oder geschlossenem Terminal: der
#   Rückweg ignoriert weitere Signale, wartet auf noch laufende Server-Schritte (Sperre) und schreibt erst in ein Protokoll.
#   War Schritt 7 schon erfolgreich, bleibt der gemeinsame Container. Am Ende steht $NEU/UMGESTELLT (Voraussetzung für Updates).
#
# Vorher: Redirect-URIs beim Schulkonto-Anbieter ergänzen (die alten bleiben bis zum Ende gültig), Nacht-Deploy der alten
# Fächer aus (Repository-Variable NACHT_DEPLOY); die Server-Sicherung muss merici.sqlite kennen
# (scripts/server/schulplattform-backup.sh; sonst bricht die Prüfung ab, übersteuern mit MERICI_SICHERUNG_PRUEFEN=aus).
# Danach von Hand (das Skript gibt die Liste aus): Reverse-Proxy der neuen Adresse, 301 von den alten Adressen,
# MCP-Verbindungen auf die neue Adresse.
set -euo pipefail

MODUS="${1:-update}"
case "$MODUS" in update|pruefen|umstellen|zurueck|konten|neu-anlegen) ;; *) echo "Aufruf: scripts/deploy-merici.sh [pruefen|umstellen|zurueck|konten …|neu-anlegen [--trocken]]" >&2; exit 2 ;; esac
[ "$#" -eq 0 ] || shift

cd "$(dirname "$0")/.."
. scripts/deploy-sperre.sh
deploy_nur_main   # alle Modi (auch umstellen und zurueck): nur der Stand von main, keine Ausnahme für das Testsystem
. scripts/deploy-env.sh
deploy_require SCHULSERVER_HOST MERICI_GESAMT_REMOTE_DIR MERICI_GESAMT_PUBLIC_URL MERICI_GESAMT_PORT
HOST="$SCHULSERVER_HOST"
NEU="$MERICI_GESAMT_REMOTE_DIR"
PUBLIC_URL="${MERICI_GESAMT_PUBLIC_URL%/}"
PORT="$MERICI_GESAMT_PORT"
NAME=merici
DOCKER=docker

# Konto-Werkzeuge in der Produktion: eigenes Skript mit den Schutzprüfungen von scripts/konten-test.sh (braucht die alten Ordner nicht)
if [ "$MODUS" = konten ]; then
  HOST="$HOST" NEU="$NEU" NAME="$NAME" DOCKER="$DOCKER" MERICI_KONTEN_AUS_DEPLOY=1 exec scripts/konten-produktion.sh "$@"
fi
# Rückfall in Minuten: Container mit der geänderten .env neu anlegen (ohne Bau), mit Sicherung vorher und Probe danach (scripts/konten-produktion.sh)
if [ "$MODUS" = neu-anlegen ]; then
  trocken=(); [ "${1:-}" != --trocken ] || { trocken=(--trocken); shift; }
  [ "$#" -eq 0 ] || { echo "Aufruf: scripts/deploy-merici.sh neu-anlegen [--trocken]" >&2; exit 2; }
  HOST="$HOST" NEU="$NEU" NAME="$NAME" DOCKER="$DOCKER" KI_NETZ="${ANGELEKTRON_KI_NETZ:-}" MERICI_KONTEN_AUS_DEPLOY=1 \
    exec scripts/konten-produktion.sh ${trocken[@]+"${trocken[@]}"} neu-anlegen
fi

# Alte Fach-Container: fach:container:ordner (Container- und Dateinamen alt aus Kompatibilität)
ALT=()
[ -z "${MERICI_REMOTE_DIR:-}" ]      || ALT+=("mathe:mericimathe:$MERICI_REMOTE_DIR")
[ -z "${ANGELEKTRON_REMOTE_DIR:-}" ] || ALT+=("physik:angelektron:$ANGELEKTRON_REMOTE_DIR")
[ -z "${NUTROTTO_REMOTE_DIR:-}" ]    || ALT+=("informatik:nutrotto:$NUTROTTO_REMOTE_DIR")
[ -z "${MUSIK_REMOTE_DIR:-}" ]       || ALT+=("musik:mericimusik:$MUSIK_REMOTE_DIR")

[ "${#ALT[@]}" -gt 0 ] || { echo "✗ Keine alten Ordner in deploy.local.env (MERICI_REMOTE_DIR …)." >&2; exit 2; }
case "$PUBLIC_URL" in https://*/*|http://*/*) echo "✗ MERICI_GESAMT_PUBLIC_URL ohne Pfad angeben ($PUBLIC_URL)." >&2; exit 2 ;; esac
case "$PORT" in *[!0-9]*|'') echo "✗ MERICI_GESAMT_PORT ist keine Zahl." >&2; exit 2 ;; esac

# Ein Skript auf dem Server ausführen; Argumente sicher gequotet, das Skript kommt über stdin
SSH_OPT=(-o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=8)
auf_server() { local a args=""; for a in "$@"; do args+=" $(printf %q "$a")"; done; ssh "${SSH_OPT[@]}" "$HOST" "bash -s --$args"; }
remote() { ssh "${SSH_OPT[@]}" "$HOST" "$@"; }
# Sperre auf dem Server: Schritte 4 bis 6 und der Rückweg laufen nie gleichzeitig (ein Server-Skript, dessen ssh abriss,
# läuft dort weiter, bis es fertig ist oder an der toten Verbindung scheitert)
SPERRE=/tmp/merici-umstellung.lock
# deploy-merici-alle.sh mit den Werten dieses Servers
merici_alle() {
  MERICI_ALLE_HOST="$HOST" MERICI_ALLE_REMOTE_DIR="$NEU" MERICI_ALLE_DOCKER="$DOCKER" MERICI_ALLE_KI_NETZ="${ANGELEKTRON_KI_NETZ:-}" \
    SCHRITTE="$1" scripts/deploy-merici-alle.sh
}

remote true </dev/null || { echo "✗ Keine SSH-Verbindung zu $HOST." >&2; exit 1; }

# ---------------------------------------------------------------------------------------------------------------------
# Prüfungen auf dem Server (pruefen, umstellen): gibt fach:quelle:uid:gid je Fach aus, bricht bei jedem Zweifel ab
pruefe_alt() {
  auf_server "$NEU" "$PORT" "$NAME" "${MERICI_SICHERUNG_PRUEFEN:-an}" "${ALT[@]}" <<'SERVER'
set -euo pipefail
NEU="$1"; PORT="$2"; NAME="$3"; SICHERUNG_PRUEFEN="$4"; shift 4
fehler=0
nein() { echo "  ✗ $*" >&2; fehler=1; }
[ "$#" -gt 0 ] || nein "Keine alten Ordner in deploy.local.env (MERICI_REMOTE_DIR …)."
for eintrag in "$@"; do
  IFS=: read -r fach container ordner <<<"$eintrag"
  [ -d "$ordner" ] || { nein "$fach: Ordner $ordner fehlt."; continue; }
  [ ! -e "$ordner/STILLGELEGT" ] || nein "$fach: $ordner ist schon stillgelegt (Umstellung lief schon? Sonst: scripts/deploy-merici.sh zurueck)."
  [ -f "$ordner/.env" ] || nein "$fach: $ordner/.env fehlt."
  [ ! -e "$ordner/app.new" ] || nein "$fach: $ordner/app.new liegt da (läuft gerade ein Deploy des alten Fachs? Abwarten, sonst nach einem Fehlschlag löschen)."
  laeuft="$(docker container inspect -f '{{.State.Running}}' "$container" 2>/dev/null || echo fehlt)"
  [ "$laeuft" != fehlt ] || { nein "$fach: Container $container gibt es nicht."; continue; }
  docker image inspect "$container:latest" >/dev/null 2>&1 || nein "$fach: Image $container:latest fehlt."
  # Quelle so, wie der alte Container sie wirklich nutzt: DATABASE_PATH aus seiner Umgebung (die Compose-Datei setzt ihn fest,
  # ein Wert in der .env wirkt dort nicht), /data muss auf $ordner/data zeigen
  mount="$(docker container inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Source}}{{end}}{{end}}' "$container")"
  [ -n "$mount" ] && [ "$(readlink -f "$mount")" = "$(readlink -f "$ordner/data")" ] \
    || { nein "$fach: /data von $container ist ${mount:-nicht eingebunden}, erwartet $ordner/data."; continue; }
  pfad="$(docker container inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$container" | grep '^DATABASE_PATH=' | tail -n 1 | cut -d= -f2- || true)"
  pfad="${pfad:-/data/$container.sqlite}"
  case "$pfad" in /data/*) quelle="$ordner/data/${pfad#/data/}" ;; *) nein "$fach: DATABASE_PATH=$pfad liegt nicht unter /data."; continue ;; esac
  [ -s "$quelle" ] || { nein "$fach: Datenbank $quelle fehlt oder ist leer."; continue; }
  [ ! -e "$quelle-journal" ] || nein "$fach: $quelle-journal liegt daneben (unterbrochener Schreibvorgang). Erst das alte Fach einmal starten und sauber stoppen."
  groesse="$(du -h "$quelle" | cut -f1)"; wal="$( [ -f "$quelle-wal" ] && du -h "$quelle-wal" | cut -f1 || echo 0)"
  echo "  $fach: $container (läuft: $laeuft), $(basename "$quelle") $groesse, wal $wal" >&2
  echo "$fach:$quelle:$(stat -c %u "$ordner/data"):$(stat -c %g "$ordner/data")"
done
if [ -e "$NEU/data/merici.sqlite" ] || [ -e "$NEU/.env" ]; then nein "$NEU enthält schon .env oder data/merici.sqlite (schon umgestellt?). Nichts geändert."; fi
if docker container inspect "$NAME" >/dev/null 2>&1; then nein "Ein Container $NAME existiert schon."; fi
if command -v ss >/dev/null 2>&1 && ss -ltnH "sport = :$PORT" | grep -q .; then nein "Port $PORT ist schon belegt."; fi
frei="$(df -Pk "$(dirname "$NEU")" | awk 'NR==2{print $4}')"
noetig=0; for eintrag in "$@"; do IFS=: read -r _ _ ordner <<<"$eintrag"; noetig=$(( noetig + $(du -sk "$ordner/data" 2>/dev/null | cut -f1 || echo 0) )); done
[ "$frei" -gt $(( noetig * 4 )) ] || nein "Zu wenig Platz: frei $(( frei / 1024 )) MB, nötig etwa $(( noetig * 4 / 1024 )) MB (Kopien, Gesamtdatei, Sicherung)."
# ein Deploy der alten Fächer, der gerade baut, könnte nach dem Stopp einen alten Container wieder anlegen
if command -v flock >/dev/null 2>&1 && ! flock -n /tmp/schulplattform-build.lock true; then
  nein "Gerade baut ein Deploy (Sperre /tmp/schulplattform-build.lock). Abwarten und Nacht-Deploy der alten Fächer ausschalten."
fi
# Server-Sicherung (falls es sie gibt): eine alte Fassung sichert nach der Umstellung still nur noch die eingefrorenen Einzeldateien
sicherung=/srv/schulplattform-backup.sh
if [ "$SICHERUNG_PRUEFEN" != aus ] && [ -f "$sicherung" ] && ! grep -q 'merici.sqlite' "$sicherung"; then
  nein "$sicherung kennt merici.sqlite noch nicht: erst die Fassung aus scripts/server/ einspielen (übersteuern: MERICI_SICHERUNG_PRUEFEN=aus)."
fi
exit "$fehler"
SERVER
}

# Neue .env zusammenführen, mit Node aus dem alten Mathe-Image (die alten Images haben das Werkzeug nicht, nur Node).
# $1 = --trocken oder leer; Werkzeug-Dateien kommen frisch aus dem Commit
env_zusammenfuehren() {
  local trocken="$1" uid="$2" gid="$3" bild wz paare=() eintrag fach container ordner
  bild="$(cut -d: -f2 <<<"${ALT[0]}"):latest"
  for eintrag in "${ALT[@]}"; do IFS=: read -r fach container ordner <<<"$eintrag"; paare+=("$fach=$ordner/.env"); done
  # Werkzeugordner neben dem neuen Ordner (nicht /tmp: Bind-Mounts aus /tmp sind je nach Docker-Installation eingeschränkt)
  wz="$(remote "mkdir -p '$(dirname "$NEU")' && mktemp -d '$(dirname "$NEU")/.merici-werkzeug.XXXXXX'")"
  git archive --format=tar HEAD apps/merici-alle/env-zusammenfuehren.mjs apps/merici-alle/faecher.mjs | remote "tar xf - -C '$wz'"
  auf_server "$NEU" "$bild" "$PUBLIC_URL" "$trocken" "$uid" "$gid" "$PORT" "$NAME" "$wz" "${paare[@]}" <<'SERVER'
set -euo pipefail
NEU="$1"; BILD="$2"; URL="$3"; TROCKEN="$4"; UID_="$5"; GID_="$6"; PORT="$7"; NAME="$8"; WZ="$9"; shift 9
trap 'rm -rf "$WZ"' EXIT
args=(--public-url "$URL" --zusatz "MERICI_NAME=$NAME" --zusatz "MERICI_PORT=$PORT" --zusatz "MERICI_UID=$UID_" --zusatz "MERICI_GID=$GID_")
mounts=(-v "$WZ:/werkzeug:ro")
for paar in "$@"; do fach="${paar%%=*}"; mounts+=(-v "${paar#*=}:/alt/$fach.env:ro"); args+=("$fach=/alt/$fach.env"); done
if [ -n "$TROCKEN" ]; then args+=(--trocken)
else mkdir -p "$NEU"; mounts+=(-v "$NEU:/neu"); args+=(--ziel /neu/.env); fi
docker run --rm --network none --user 0 --entrypoint node "${mounts[@]}" "$BILD" /werkzeug/apps/merici-alle/env-zusammenfuehren.mjs "${args[@]}"
SERVER
}

# ---------------------------------------------------------------------------------------------------------------------
# Rückweg: gemeinsamen Container stoppen, alte wieder an. $1 = beiseite (automatisch nach Fehlschlag: neue .env und Daten
# beiseitelegen, damit ein neuer Versuch sauber beginnt) oder still (zurueck von Hand: neuer Ordner wird stillgelegt, Daten bleiben)
alte_wieder_an() {
  auf_server "$NEU" "$NAME" "$1" "$SPERRE" "${ALT[@]}" <<'SERVER'
set -uo pipefail
NEU="$1"; NAME="$2"; ART="$3"; SPERRE="$4"; shift 4
trap '' PIPE HUP   # auch ohne Leser (abgerissene Verbindung) bis zum Ende laufen
if command -v flock >/dev/null 2>&1; then
  exec 8>"$SPERRE"
  flock -w 1800 8 || echo "  (ein anderer Schritt hält die Sperre seit 30 Minuten, mache trotzdem weiter)"
fi
rm -f "$NEU/UMGESTELLT"
if docker container inspect "$NAME" >/dev/null 2>&1; then
  docker update --restart=no "$NAME" >/dev/null; docker stop -t 30 "$NAME" >/dev/null && echo "  $NAME gestoppt."
  # nach einem Fehlversuch entfernen (Daten liegen im Ordner, nicht im Container), sonst wiese ihn der nächste Versuch ab
  [ "$ART" != beiseite ] || docker rm "$NAME" >/dev/null
fi
stempel="$(date +%Y%m%d-%H%M%S)"
if [ "$ART" = beiseite ]; then
  [ ! -e "$NEU/.env" ] || mv "$NEU/.env" "$NEU/.env.fehlversuch-$stempel"
  [ ! -d "$NEU/data" ] || mv "$NEU/data" "$NEU/data.fehlversuch-$stempel"
  echo "  Neue .env und Daten beiseitegelegt (*.fehlversuch-$stempel)."
else
  touch "$NEU/STILLGELEGT"
fi
ok=1
for eintrag in "$@"; do
  IFS=: read -r fach container ordner <<<"$eintrag"
  rm -f "$ordner/STILLGELEGT"
  docker update --restart=unless-stopped "$container" >/dev/null && docker start "$container" >/dev/null || ok=0
  sleep 1
  echo "  $fach: $container läuft: $(docker container inspect -f '{{.State.Running}}' "$container" 2>/dev/null || echo fehlt)"
done
[ "$ok" = 1 ]
SERVER
}

# Abbruch der Umstellung (EXIT-Trap, ZURUECK=env ab Schritt 2, =1 ab Schritt 4). Läuft auch ohne Terminal (SIGHUP) und
# bei einem zweiten Strg-C zu Ende: weitere Signale werden ignoriert, die Ausgabe geht erst in ein Protokoll.
abbruch() {
  local stufe="${ZURUECK:-0}" log
  [ "$stufe" != 0 ] || return 0
  ZURUECK=0
  trap '' HUP INT TERM PIPE
  set +e
  log="$(mktemp "${TMPDIR:-/tmp}/merici-umstellung.XXXXXX")"
  {
    echo "✗ Umstellung abgebrochen ($(date '+%F %T')). Bitte nicht unterbrechen, es wird aufgeräumt …"
    if [ "$stufe" = env ]; then
      remote "[ ! -e '$NEU/.env' ] || mv '$NEU/.env' '$NEU/.env.fehlversuch-$(date +%Y%m%d-%H%M%S)'" </dev/null \
        && echo "  Neue .env beiseitegelegt. Die alten Container liefen die ganze Zeit weiter."
    else
      # War Schritt 7 schon durch (alle Fächer antworteten, nur die Schlussausgaben fehlen)? Ohne Antwort vom Server nichts tun.
      local erfolg="" i
      for i in 1 2 3 4 5; do
        erfolg="$(remote "if test -f '$NEU/app/.deployed-rev'; then echo ja; else echo nein; fi" </dev/null 2>/dev/null)" && [ -n "$erfolg" ] && break
        erfolg=""; sleep 3
      done
      if [ -z "$erfolg" ]; then
        echo "✗ Keine Verbindung zum Server: nichts zurückgerollt. Von Hand prüfen (docker ps -a), dann scripts/deploy-merici.sh zurueck."
      elif [ "$erfolg" = ja ]; then
        remote "touch '$NEU/UMGESTELLT'" </dev/null
        echo "  Der gemeinsame Container war schon erfolgreich gestartet und läuft weiter. Weiter mit der Liste von Hand."
      else
        echo "  Starte die alten Container wieder …"
        alte_wieder_an beiseite || echo "✗ Bitte von Hand prüfen (docker ps -a), danach scripts/deploy-merici.sh zurueck."
      fi
    fi
  } >"$log" 2>&1
  cat "$log" >&2 2>/dev/null || true
  echo "  (Protokoll: $log)" >&2 2>/dev/null || true
}

# Die alten Container müssen nach dem Stopp aus bleiben (ein alter Deploy könnte sonst einen wieder anlegen)
alte_noch_aus() {
  auf_server "${ALT[@]}" <<'SERVER'
set -euo pipefail
for eintrag in "$@"; do
  IFS=: read -r fach container ordner <<<"$eintrag"
  laeuft="$(docker container inspect -f '{{.State.Running}}' "$container" 2>/dev/null || echo false)"
  [ "$laeuft" = false ] || { echo "  ✗ $container läuft wieder (ein Deploy der alten Fächer?)." >&2; exit 1; }
done
SERVER
}

checkliste() {
  local fach eintrag container ordner
  echo
  echo "Noch von Hand (in dieser Reihenfolge):"
  echo "  1. Schulkonto-Anbieter (IServ): diese Redirect-URIs eingetragen? (am besten schon vorher)"
  for eintrag in "${ALT[@]}"; do IFS=: read -r fach container ordner <<<"$eintrag"
    echo "       $PUBLIC_URL/$fach/auth/iserv/callback"; done
  echo "  2. Reverse-Proxy (Plesk): ${PUBLIC_URL#*://} → http://127.0.0.1:$PORT (Websockets an, Proxy-Puffer aus wie bisher)."
  echo "  3. Alte Adressen dauerhaft (301) umleiten, Pfad mitnehmen (nginx: return 301 <neu>/<fach>\$request_uri):"
  for eintrag in "${ALT[@]}"; do IFS=: read -r fach container ordner <<<"$eintrag"
    echo "       alte Adresse von $fach → $PUBLIC_URL/$fach/"; done
  echo "  4. MCP-Verbindungen (Claude u. a.) auf $PUBLIC_URL/<fach>/mcp umstellen; die Schlüssel bleiben gültig,"
  echo "       der Umleitung folgen MCP-Programme nicht."
  echo "  5. Server-Sicherung: der nächste Lauf muss „merici“ melden (sichert $NEU/data/merici.sqlite mit sqlite3 .backup)."
  echo "  6. Alle melden sich einmal neu an (neue Adresse). Installierte Web-Apps neu hinzufügen."
  echo "  Die alten Ordner und Datenbanken bleiben unverändert liegen (Rückweg: scripts/deploy-merici.sh zurueck)."
}

# ---------------------------------------------------------------------------------------------------------------------
case "$MODUS" in
  pruefen)
    echo "→ Prüfe die alten Fach-Container auf $HOST …"
    zeilen="$(pruefe_alt)" || { echo "✗ So geht die Umstellung nicht (siehe oben)." >&2; exit 1; }
    uid="$(head -n 1 <<<"$zeilen" | cut -d: -f3)"; gid="$(head -n 1 <<<"$zeilen" | cut -d: -f4)"
    echo "→ Neue .env (Trockenlauf, nur Namen):"
    env_zusammenfuehren --trocken "$uid" "$gid"
    echo "✓ Die Umstellung kann laufen: scripts/deploy-merici.sh umstellen"
    ;;

  umstellen)
    echo "→ 1. Prüfe die alten Fach-Container auf $HOST …"
    zeilen="$(pruefe_alt)" || { echo "✗ So geht die Umstellung nicht (siehe oben). Nichts geändert." >&2; exit 1; }
    uid="$(head -n 1 <<<"$zeilen" | cut -d: -f3)"; gid="$(head -n 1 <<<"$zeilen" | cut -d: -f4)"
    # Ab hier räumt ein Abbruch auf (Fehler, Strg-C, geschlossenes Terminal): erst nur die neue .env, ab Schritt 4 der Rückweg
    ZURUECK=env
    trap abbruch EXIT
    trap 'exit 129' HUP; trap 'exit 130' INT; trap 'exit 143' TERM
    echo "→ 2. Schreibe $NEU/.env …"
    env_zusammenfuehren "" "$uid" "$gid"
    remote "set -e; mkdir -p '$NEU/data' '$NEU/backup'; chown $uid:$gid '$NEU/data'; chmod 700 '$NEU/data' '$NEU/backup'"
    echo "→ 3. Code hochladen und bauen (die alten Container laufen weiter) …"
    merici_alle bauen || { echo "✗ Bauen fehlgeschlagen, die alten Container laufen unverändert." >&2; exit 1; }
    remote "rm -f '$NEU/app/.deployed-rev'"   # entsteht erst, wenn Schritt 7 gelingt (daran erkennt der Abbruch den Erfolg)

    ZURUECK=1

    echo "→ 4. Stoppe die alten Container …"
    auf_server "$SPERRE" "${ALT[@]}" <<'SERVER'
set -euo pipefail
SPERRE="$1"; shift
if command -v flock >/dev/null 2>&1; then exec 8>"$SPERRE"; flock -w 600 8; fi
for eintrag in "$@"; do
  IFS=: read -r fach container ordner <<<"$eintrag"
  docker update --restart=no "$container" >/dev/null
  docker stop -t 60 "$container" >/dev/null
  [ "$(docker container inspect -f '{{.State.Running}}' "$container")" = false ] || { echo "  ✗ $container läuft noch." >&2; exit 1; }
  printf 'Stillgelegt am %s: Merici läuft im gemeinsamen Container (scripts/deploy-merici.sh).\n' "$(date -Is)" > "$ordner/STILLGELEGT"
  echo "  $fach: $container gestoppt, $ordner stillgelegt."
done
SERVER

    echo "→ 5. Kopiere die Datenbanken (jede Datei per SHA-256 verglichen) …"
    # shellcheck disable=SC2086  # eine Zeile je Fach, ohne Leerzeichen
    auf_server "$NEU" "$uid" "$gid" "$SPERRE" $zeilen <<'SERVER'
set -euo pipefail
NEU="$1"; UID_="$2"; GID_="$3"; SPERRE="$4"; shift 4
if command -v flock >/dev/null 2>&1; then
  exec 8>"$SPERRE"; flock -w 600 8
  # Die Server-Sicherung öffnet die Datenbanken; schließt sie als letzte Verbindung, legt SQLite den -wal in die Hauptdatei
  # (gleicher Inhalt, andere Bytes, -wal weg). Mitten im Kopieren ergäbe das Hauptdatei alt + kein -wal. Also ihre Sperre halten.
  if [ -w /run ] || [ -w /run/schulplattform-backup.lock ]; then exec 7>>/run/schulplattform-backup.lock; flock -w 900 7; fi   # auch vor dem ersten Lauf nach einem Neustart (tmpfs)
fi
# Fingerabdruck aller Teile einer Datenbank (vorhanden oder nicht): vor und nach dem Kopieren muss er gleich sein
teile() { local t; for t in "" -wal -shm; do if [ -f "$1$t" ]; then echo "$t $(sha256sum < "$1$t")"; else echo "$t fehlt"; fi; done; }
name_von() { case "$1" in mathe) echo mericimathe ;; physik) echo angelektron ;; informatik) echo nutrotto ;; musik) echo mericimusik ;; esac; }
for zeile in "$@"; do
  IFS=: read -r fach quelle _ _ <<<"$zeile"
  ziel="$NEU/data/$(name_von "$fach").sqlite"
  vorher="$(teile "$quelle")"
  for teil in "" -wal -shm; do
    [ -f "$quelle$teil" ] || continue
    [ ! -e "$ziel$teil" ] || { echo "  ✗ $ziel$teil existiert schon." >&2; exit 1; }
    cp -p "$quelle$teil" "$ziel$teil"
    a="$(sha256sum < "$quelle$teil")"; b="$(sha256sum < "$ziel$teil")"
    [ "$a" = "$b" ] || { echo "  ✗ Kopie von $quelle$teil weicht ab." >&2; exit 1; }
    chown "$UID_:$GID_" "$ziel$teil"
  done
  [ "$(teile "$quelle")" = "$vorher" ] || { echo "  ✗ $fach: Quelle hat sich während des Kopierens verändert (wer öffnet sie?)." >&2; exit 1; }
  echo "  $fach: $(basename "$quelle") → $(basename "$ziel") gleich"
done
SERVER

    echo "→ 6. Führe zusammen (merici-daten, jede Tabelle Hash-gleich nachgewiesen) …"
    remote "set -e; cd '$NEU/app'; $DOCKER tag $NAME:kandidat $NAME:latest
      L=''; if command -v flock >/dev/null 2>&1; then L='flock -w 600 $SPERRE'; fi
      \$L $DOCKER compose -p $NAME -f apps/merici-alle/docker-compose.yml --env-file ../.env run --rm --no-deps -T $NAME \
        node --import tsx /repo/packages/kern/scripts/merici-daten.ts zusammenfuehren"
    alte_noch_aus

    echo "→ 7. Starte den gemeinsamen Container …"
    merici_alle starten
    # läuft ein alter wieder, schreibt er seit der Kopie in die alte Datei: dann gilt der Start nicht, Rückweg auf die alten
    alte_noch_aus || { remote "rm -f '$NEU/app/.deployed-rev'" </dev/null; exit 1; }
    remote "touch '$NEU/UMGESTELLT'"
    ZURUECK=0
    echo "✓ Umgestellt: $PUBLIC_URL/<fach>/ läuft im gemeinsamen Container."
    checkliste
    ;;

  zurueck)
    echo "⚠ Rückweg: Der gemeinsame Container wird gestoppt, die alten Fach-Container laufen mit ihren alten Datenbanken weiter."
    echo "  Was seit der Umstellung geschrieben wurde, steht nur in $NEU/data/merici.sqlite und fehlt dann in den alten Fächern."
    echo "  Herausholen (vorher): merici-daten zurueck --ziel-ordner <leerer Ordner> bzw. heraus --fach <fach> --ziel <datei>."
    printf "  Wirklich zurück? [j/N] "
    read -r antwort || antwort=""
    case "$antwort" in j|J|ja|Ja) ;; *) echo "Abgebrochen."; exit 1 ;; esac
    alte_wieder_an still
    echo "✓ Alte Container laufen wieder, $NEU ist stillgelegt (Reverse-Proxy und Umleitungen von Hand zurückstellen)."
    ;;

  update)
    # Erst nach der Umstellung: solange ein alter Ordner nicht stillgelegt ist, liefen sonst zwei Stände nebeneinander;
    # UMGESTELLT schreibt nur eine vollständig gelungene Umstellung (nach einem abgebrochenen Lauf fehlte sonst ein Teil der Daten)
    if ! remote "test -f '$NEU/UMGESTELLT'" </dev/null; then
      echo "✗ $NEU/UMGESTELLT fehlt: Die Umstellung ist nicht (vollständig) gelaufen. Erst scripts/deploy-merici.sh pruefen bzw. zurueck." >&2; exit 1
    fi
    for eintrag in "${ALT[@]}"; do
      IFS=: read -r fach container ordner <<<"$eintrag"
      if remote "test -d '$ordner' && test ! -e '$ordner/STILLGELEGT'" </dev/null; then
        echo "✗ $fach läuft noch im alten Container ($ordner). Zuerst: scripts/deploy-merici.sh pruefen, dann umstellen." >&2; exit 1
      fi
    done
    # TESTSYSTEM_HINWEIS öffnet die Messseite /spike-0b und das Callback-Präfix „spike.“ (spike-0b.mjs, verteiler.mjs): in der Produktion nie.
    # Kopiert jemand die .env des Testsystems als Vorlage, bricht der Deploy hier ab, bevor gebaut wird (der Server liefert nur ja oder nein).
    if remote "grep -qE '^[[:space:]]*(export[[:space:]]+)?TESTSYSTEM_HINWEIS[[:space:]]*=[[:space:]]*[^[:space:]#]' '$NEU/.env'" </dev/null; then
      echo "✗ $NEU/.env setzt TESTSYSTEM_HINWEIS: Das öffnet in der Produktion die Messseite /spike-0b und das Callback-Präfix „spike.“. Zeile entfernen. Nichts geändert." >&2; exit 1
    fi
    merici_alle "bauen starten"
    ;;
esac
