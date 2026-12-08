#!/usr/bin/env bash
# Der gemeinsame Merici-Container auf dem eigenen Server (eine Adresse mit Pfaden /mathe, /physik, …, ein Prozess,
# eine Datei merici.sqlite) statt der einzelnen Fach-Container.
#
#   scripts/deploy-merici.sh pruefen     nur nachsehen, ob die Umstellung gehen würde (ändert nichts)
#   scripts/deploy-merici.sh umstellen   einmalig: einzelne Fach-Container → gemeinsamer Container (Ablauf unten)
#   scripts/deploy-merici.sh             Update des gemeinsamen Containers (nach der Umstellung, wie deploy-app.sh)
#   scripts/deploy-merici.sh zurueck     Rückweg: gemeinsamen Container stoppen, die alten Fach-Container wieder starten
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
#   Schlägt ab Schritt 4 etwas fehl, laufen die alten Container automatisch wieder (neue .env und Kopien werden beiseitegelegt).
#
# Danach von Hand (das Skript gibt die Liste aus): Reverse-Proxy der neuen Adresse, 301 von den alten Adressen,
# Redirect-URIs beim Schulkonto-Anbieter, Server-Sicherung auf merici.sqlite umstellen.
set -euo pipefail

MODUS="${1:-update}"
case "$MODUS" in update|pruefen|umstellen|zurueck) ;; *) echo "Aufruf: scripts/deploy-merici.sh [pruefen|umstellen|zurueck]" >&2; exit 2 ;; esac

cd "$(dirname "$0")/.."
. scripts/deploy-env.sh
deploy_require SCHULSERVER_HOST MERICI_GESAMT_REMOTE_DIR MERICI_GESAMT_PUBLIC_URL MERICI_GESAMT_PORT
HOST="$SCHULSERVER_HOST"
NEU="$MERICI_GESAMT_REMOTE_DIR"
PUBLIC_URL="${MERICI_GESAMT_PUBLIC_URL%/}"
PORT="$MERICI_GESAMT_PORT"
NAME=merici
DOCKER=docker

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
auf_server() { local a args=""; for a in "$@"; do args+=" $(printf %q "$a")"; done; ssh -o BatchMode=yes "$HOST" "bash -s --$args"; }
remote() { ssh -o BatchMode=yes "$HOST" "$@"; }
# deploy-merici-alle.sh mit den Werten dieses Servers
merici_alle() {
  MERICI_ALLE_HOST="$HOST" MERICI_ALLE_REMOTE_DIR="$NEU" MERICI_ALLE_DOCKER="$DOCKER" MERICI_ALLE_KI_NETZ="${ANGELEKTRON_KI_NETZ:-}" \
    SCHRITTE="$1" scripts/deploy-merici-alle.sh
}

remote true </dev/null || { echo "✗ Keine SSH-Verbindung zu $HOST." >&2; exit 1; }

# ---------------------------------------------------------------------------------------------------------------------
# Prüfungen auf dem Server (pruefen, umstellen): gibt fach:quelle:uid:gid je Fach aus, bricht bei jedem Zweifel ab
pruefe_alt() {
  auf_server "$NEU" "$PORT" "$NAME" "${ALT[@]}" <<'SERVER'
set -euo pipefail
NEU="$1"; PORT="$2"; NAME="$3"; shift 3
fehler=0
nein() { echo "  ✗ $*" >&2; fehler=1; }
[ "$#" -gt 0 ] || nein "Keine alten Ordner in deploy.local.env (MERICI_REMOTE_DIR …)."
for eintrag in "$@"; do
  IFS=: read -r fach container ordner <<<"$eintrag"
  [ -d "$ordner" ] || { nein "$fach: Ordner $ordner fehlt."; continue; }
  [ ! -e "$ordner/STILLGELEGT" ] || nein "$fach: $ordner ist schon stillgelegt (Umstellung lief schon? Sonst: scripts/deploy-merici.sh zurueck)."
  [ -f "$ordner/.env" ] || nein "$fach: $ordner/.env fehlt."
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
  auf_server "$NEU" "$NAME" "$1" "${ALT[@]}" <<'SERVER'
set -uo pipefail
NEU="$1"; NAME="$2"; ART="$3"; shift 3
if docker container inspect "$NAME" >/dev/null 2>&1; then docker update --restart=no "$NAME" >/dev/null; docker stop -t 30 "$NAME" >/dev/null && echo "  $NAME gestoppt."; fi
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

checkliste() {
  local fach eintrag container ordner
  echo
  echo "Noch von Hand (in dieser Reihenfolge):"
  echo "  1. Reverse-Proxy (Plesk): ${PUBLIC_URL#*://} → http://127.0.0.1:$PORT (Websockets an, Proxy-Puffer aus wie bisher)."
  echo "  2. Alte Adressen dauerhaft (301) umleiten, Pfad mitnehmen:"
  for eintrag in "${ALT[@]}"; do IFS=: read -r fach container ordner <<<"$eintrag"
    echo "       alte Adresse von $fach → $PUBLIC_URL/$fach/"; done
  echo "  3. Schulkonto-Anbieter (IServ): Redirect-URIs eintragen:"
  for eintrag in "${ALT[@]}"; do IFS=: read -r fach container ordner <<<"$eintrag"
    echo "       $PUBLIC_URL/$fach/auth/iserv/callback"; done
  echo "  4. Server-Sicherung: statt der Einzeldateien $NEU/data/merici.sqlite sichern, im laufenden Betrieb nur mit"
  echo "       docker exec $NAME node --import tsx /repo/packages/kern/scripts/merici-daten.ts sichern"
  echo "  5. Alle melden sich einmal neu an (neue Adresse). Installierte Web-Apps neu hinzufügen."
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
    echo "→ 2. Schreibe $NEU/.env …"
    env_zusammenfuehren "" "$uid" "$gid"
    remote "set -e; mkdir -p '$NEU/data' '$NEU/backup'; chown $uid:$gid '$NEU/data'; chmod 700 '$NEU/data' '$NEU/backup'"
    echo "→ 3. Code hochladen und bauen (die alten Container laufen weiter) …"
    if ! merici_alle bauen; then
      remote "mv '$NEU/.env' '$NEU/.env.fehlversuch-$(date +%Y%m%d-%H%M%S)'" || true
      echo "✗ Bauen fehlgeschlagen, die alten Container laufen unverändert. Neue .env beiseitegelegt." >&2; exit 1
    fi

    # Ab hier: bei jedem Fehler die alten Container wieder starten
    ZURUECK=1
    trap 'if [ "${ZURUECK:-0}" = 1 ]; then echo "✗ Umstellung abgebrochen, starte die alten Container wieder …" >&2; alte_wieder_an beiseite || echo "✗ Bitte von Hand prüfen: docker ps -a" >&2; fi' EXIT

    echo "→ 4. Stoppe die alten Container …"
    auf_server "${ALT[@]}" <<'SERVER'
set -euo pipefail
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
    auf_server "$NEU" "$uid" "$gid" $zeilen <<'SERVER'
set -euo pipefail
NEU="$1"; UID_="$2"; GID_="$3"; shift 3
name_von() { case "$1" in mathe) echo mericimathe ;; physik) echo angelektron ;; informatik) echo nutrotto ;; musik) echo mericimusik ;; esac; }
for zeile in "$@"; do
  IFS=: read -r fach quelle _ _ <<<"$zeile"
  ziel="$NEU/data/$(name_von "$fach").sqlite"
  for teil in "" -wal -shm; do
    [ -f "$quelle$teil" ] || continue
    [ ! -e "$ziel$teil" ] || { echo "  ✗ $ziel$teil existiert schon." >&2; exit 1; }
    cp -p "$quelle$teil" "$ziel$teil"
    a="$(sha256sum < "$quelle$teil")"; b="$(sha256sum < "$ziel$teil")"
    [ "$a" = "$b" ] || { echo "  ✗ Kopie von $quelle$teil weicht ab." >&2; exit 1; }
    chown "$UID_:$GID_" "$ziel$teil"
  done
  echo "  $fach: $(basename "$quelle") → $(basename "$ziel") gleich"
done
SERVER

    echo "→ 6. Führe zusammen (merici-daten, jede Tabelle Hash-gleich nachgewiesen) …"
    remote "set -e; cd '$NEU/app'; $DOCKER tag $NAME:kandidat $NAME:latest
      $DOCKER compose -p $NAME -f apps/merici-alle/docker-compose.yml --env-file ../.env run --rm --no-deps -T $NAME \
        node --import tsx /repo/packages/kern/scripts/merici-daten.ts zusammenfuehren"

    echo "→ 7. Starte den gemeinsamen Container …"
    merici_alle starten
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
    # Erst nach der Umstellung: solange ein alter Ordner nicht stillgelegt ist, liefen sonst zwei Stände nebeneinander
    for eintrag in "${ALT[@]}"; do
      IFS=: read -r fach container ordner <<<"$eintrag"
      if remote "test -d '$ordner' && test ! -e '$ordner/STILLGELEGT'" </dev/null; then
        echo "✗ $fach läuft noch im alten Container ($ordner). Zuerst: scripts/deploy-merici.sh pruefen, dann umstellen." >&2; exit 1
      fi
    done
    merici_alle "bauen starten"
    ;;
esac
