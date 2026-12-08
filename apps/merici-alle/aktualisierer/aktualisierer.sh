#!/bin/sh
# Merici-Aktualisierer: holt zur eingestellten Zeit das neueste Image und startet Merici damit neu.
# Läuft als eigener Container neben Merici (apps/merici-alle/installation/docker-compose.yml, Profil „aktualisierer“).
#
#   aktualisierer          Dauerbetrieb: wartet auf die eingestellte Zeit (Standard)
#   aktualisierer jetzt    sofort einmal prüfen und, falls es Neues gibt, aktualisieren
#   aktualisierer status   letzten Stand zeigen
#
# Ablauf einer Aktualisierung:
#   1. neues Image holen (Merici läuft dabei weiter); ist es dasselbe wie im Betrieb, endet der Lauf hier
#   2. Merici anhalten und die Datenbanken nach backup/ kopieren (die letzten MERICI_UPDATE_SICHERUNGEN Läufe bleiben)
#   3. mit dem neuen Image starten und auf den Healthcheck warten
#   4. wird Merici nicht gesund: Datenbanken zurückkopieren, altes Image wieder starten, das neue merken und überspringen,
#      bis es ein noch neueres gibt
# Der Stand steht in data/aktualisierer/status.json, Merici zeigt ihn in der Verwaltung unter „Version“.
#
# Einstellungen (in der .env der Installation):
#   MERICI_UPDATE              aus | taeglich | woechentlich (Standard woechentlich)
#   MERICI_UPDATE_ZEIT         Uhrzeit HH:MM (Standard 03:00, Zeitzone TZ, Standard Europe/Berlin)
#   MERICI_UPDATE_TAG          Wochentag bei woechentlich: mo di mi do fr sa so oder 1 bis 7 (Standard so)
#   MERICI_UPDATE_WARTEN       Sekunden, die Merici nach dem Start gesund werden muss (Standard 900: die einmalige Übernahme alter Einzeldateien kann bei großen Datenbanken dauern)
#   MERICI_UPDATE_SICHERUNGEN  so viele Sicherungen bleiben (Standard 10)
#   MERICI_DIENST              Name des Dienstes in der docker-compose.yml (Standard merici)
set -eu

DIENST="${MERICI_DIENST:-merici}"
INSTALLATION=/installation
STATUS_DIR="$INSTALLATION/data/aktualisierer"
STATUS="$STATUS_DIR/status.json"
FEHLGESCHLAGEN="$STATUS_DIR/fehlgeschlagen"
MODUS="${MERICI_UPDATE:-woechentlich}"
ZEIT="${MERICI_UPDATE_ZEIT:-03:00}"
TAG="${MERICI_UPDATE_TAG:-so}"
WARTEN="${MERICI_UPDATE_WARTEN:-900}"
SICHERUNGEN="${MERICI_UPDATE_SICHERUNGEN:-10}"

log() { echo "[aktualisierer] $(date '+%Y-%m-%d %H:%M:%S') $*"; }

# Wochentag als Zahl 1 (Montag) bis 7 (Sonntag)
tag_nummer() {
  case "$(echo "$1" | tr '[:upper:]' '[:lower:]')" in
    1|mo|montag) echo 1 ;; 2|di|dienstag) echo 2 ;; 3|mi|mittwoch) echo 3 ;; 4|do|donnerstag) echo 4 ;;
    5|fr|freitag) echo 5 ;; 6|sa|samstag) echo 6 ;; 7|so|sonntag) echo 7 ;; *) echo "" ;;
  esac
}

pruefe_einstellungen() {
  case "$MODUS" in aus|taeglich|woechentlich) ;; *) log "MERICI_UPDATE=$MODUS ist unbekannt (aus, taeglich oder woechentlich)."; exit 2 ;; esac
  echo "$ZEIT" | grep -qE '^([01][0-9]|2[0-3]):[0-5][0-9]$' || { log "MERICI_UPDATE_ZEIT=$ZEIT ist keine Uhrzeit (HH:MM)."; exit 2; }
  TAG_NR="$(tag_nummer "$TAG")"
  [ -n "$TAG_NR" ] || { log "MERICI_UPDATE_TAG=$TAG ist kein Wochentag (mo bis so)."; exit 2; }
  echo "$WARTEN" | grep -qE '^[0-9]+$' || { log "MERICI_UPDATE_WARTEN=$WARTEN ist keine Zahl."; exit 2; }
}

# Ordner der Installation auf dem Server: die Quelle unseres Mounts /installation. Docker Compose bekommt ihn als
# Projektordner, damit ./data und ./.env für den neuen Merici-Container auf dem Server richtig aufgelöst werden.
# Im Container zeigt derselbe Pfad per Verweis auf /installation.
richte_projekt_ein() {
  ICH="$(hostname)"
  HOST_DIR="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/installation"}}{{.Source}}{{end}}{{end}}' "$ICH")"
  PROJEKT="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$ICH")"
  [ -n "$HOST_DIR" ] || { log "Der Ordner der Installation ist nicht als /installation eingebunden."; exit 2; }
  [ -n "$PROJEKT" ] || { log "Der Aktualisierer läuft nicht über Docker Compose (kein Projektname)."; exit 2; }
  if [ "$HOST_DIR" != "$INSTALLATION" ] && [ ! -e "$HOST_DIR" ]; then
    mkdir -p "$(dirname "$HOST_DIR")"
    ln -s "$INSTALLATION" "$HOST_DIR"
  fi
  DATEIEN="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$ICH")"
  set --
  ARGS=""
  OLDIFS="$IFS"; IFS=','
  for f in $DATEIEN; do ARGS="$ARGS -f $f"; done
  IFS="$OLDIFS"
  [ -n "$ARGS" ] || ARGS="-f $HOST_DIR/docker-compose.yml"
}

compose() {
  # shellcheck disable=SC2086
  docker compose -p "$PROJEKT" --project-directory "$HOST_DIR" $ARGS "$@"
}

container_von() { compose ps -a -q "$DIENST" 2>/dev/null | head -n 1; }
version_von() { docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$1" 2>/dev/null || true; }
gesundheit() { docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$1" 2>/dev/null || echo fehlt; }

# Stand für Merici (Verwaltung › Version) und für „aktualisierer status“
schreibe_status() { # ergebnis meldung vorher nachher
  mkdir -p "$STATUS_DIR"
  naechster="$(naechster_lauf)"
  tmp="$STATUS.tmp"
  printf '{"zeit":"%s","ergebnis":"%s","meldung":"%s","vorher":"%s","nachher":"%s","modus":"%s","zeitpunkt":"%s","tag":%s,"naechster":"%s"}\n' \
    "$(date -Iseconds)" "$1" "$(echo "$2" | tr -d '"\\')" "$3" "$4" "$MODUS" "$ZEIT" "$TAG_NR" "$naechster" > "$tmp"
  chmod 644 "$tmp"; mv "$tmp" "$STATUS"
}

# Nächster geplanter Lauf als Text (für die Anzeige)
naechster_lauf() {
  case "$MODUS" in
    aus) echo "" ;;
    taeglich) echo "täglich $ZEIT" ;;
    woechentlich) set -- Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag; eval "echo \"\${$TAG_NR} $ZEIT\"" ;;
  esac
}

sichere() { # Ziel-Ordner
  mkdir -p "$1"
  for db in "$INSTALLATION"/data/*.sqlite "$INSTALLATION"/data/*.sqlite-wal "$INSTALLATION"/data/*.sqlite-shm; do
    [ -f "$db" ] && cp -p "$db" "$1/"
  done
  # ältere Sicherungen dieses Aktualisierers aufräumen
  ls -1d "$INSTALLATION"/backup/vor-update-* 2>/dev/null | sort -r | tail -n +"$((SICHERUNGEN + 1))" | while read -r alt; do rm -rf "$alt"; done
}

stelle_wieder_her() { # Sicherungs-Ordner
  # Datenbanken, die erst der Versuch angelegt hat (z. B. merici.sqlite beim Umstieg auf eine Datei), beiseitelegen statt löschen:
  # die alte Version kennt sie nicht, und ein späterer Versuch soll nicht mit diesem Stand weitermachen
  verworfen="$(date +%Y%m%d-%H%M%S)"
  for db in "$INSTALLATION"/data/*.sqlite; do
    [ -f "$db" ] || continue
    [ -f "$1/$(basename "$db")" ] && continue
    for teil in "" -wal -shm; do [ -f "$db$teil" ] && mv "$db$teil" "$db.verworfen-$verworfen$teil"; done
    log "$(basename "$db") stammt aus dem Versuch, beiseitegelegt als $(basename "$db").verworfen-$verworfen"
  done
  rm -f "$INSTALLATION"/data/*.sqlite-wal "$INSTALLATION"/data/*.sqlite-shm
  for db in "$1"/*; do [ -f "$db" ] && cp -p "$db" "$INSTALLATION/data/"; done
}

warte_auf_gesund() { # Container → 0 gesund, 1 nicht
  ende=$(( $(date +%s) + WARTEN ))
  while [ "$(date +%s)" -lt "$ende" ]; do
    c="$(container_von)"
    s="$(gesundheit "${c:-x}")"
    case "$s" in
      healthy) return 0 ;;
      unhealthy|exited|dead) log "Merici ist $s."; return 1 ;;
    esac
    sleep 3
  done
  log "Merici ist nach $WARTEN s nicht gesund."
  return 1
}

# Nur ein Lauf zur selben Zeit (Zeitplan und „aktualisierer jetzt“ von Hand)
SPERRE=/tmp/aktualisierer.sperre
aktualisiere() {
  if ! mkdir "$SPERRE" 2>/dev/null; then log "Es läuft schon eine Aktualisierung."; return 1; fi
  rc=0; aktualisiere_gesperrt || rc=$?
  rmdir "$SPERRE" 2>/dev/null || true
  return "$rc"
}

aktualisiere_gesperrt() {
  bild="$(compose config --images "$DIENST" | head -n 1)"
  [ -n "$bild" ] || { log "Kein Image für den Dienst $DIENST gefunden."; schreibe_status fehler "Kein Image für den Dienst $DIENST" "" ""; return 1; }
  alt_c="$(container_von)"
  alt_id=""
  [ -z "$alt_c" ] || alt_id="$(docker inspect -f '{{.Image}}' "$alt_c")"
  alt_v="$(version_von "${alt_id:-$bild}")"

  log "Prüfe $bild …"
  if ! compose pull --quiet "$DIENST"; then
    log "Das Image ließ sich nicht holen."
    schreibe_status fehler "Das Image ließ sich nicht holen (Netz oder Registry)." "$alt_v" ""
    return 1
  fi
  neu_id="$(docker image inspect -f '{{.Id}}' "$bild")"
  neu_v="$(version_von "$neu_id")"
  if [ "$neu_id" = "$alt_id" ]; then
    log "Merici ist aktuell (${alt_v:-?})."
    schreibe_status aktuell "Merici ist aktuell." "$alt_v" "$alt_v"
    return 0
  fi
  if [ -f "$FEHLGESCHLAGEN" ] && [ "$(cat "$FEHLGESCHLAGEN")" = "$neu_id" ]; then
    log "Version ${neu_v:-?} ist schon einmal nicht gestartet, sie wird übersprungen. Merici bleibt auf ${alt_v:-?}."
    schreibe_status uebersprungen "Version ${neu_v:-?} startete beim letzten Versuch nicht und wird übersprungen." "$alt_v" "$neu_v"
    # das Etikett wieder auf die laufende Version, damit ein Neustart des Servers nicht die fehlerhafte nimmt
    [ -z "$alt_id" ] || docker tag "$alt_id" "$bild"
    return 0
  fi

  stempel="$(date +%Y%m%d-%H%M%S)"
  sicherung="$INSTALLATION/backup/vor-update-$stempel"
  log "Neue Version ${neu_v:-?} (bisher ${alt_v:-?}). Halte Merici an und sichere die Datenbanken nach backup/vor-update-$stempel …"
  [ -z "$alt_c" ] || compose stop "$DIENST"
  sichere "$sicherung"

  log "Starte Merici mit der neuen Version …"
  if compose up -d --no-deps --pull never "$DIENST" && warte_auf_gesund; then
    rm -f "$FEHLGESCHLAGEN"
    docker image prune -f >/dev/null 2>&1 || true
    log "Fertig: Merici läuft mit ${neu_v:-?}."
    schreibe_status aktualisiert "Merici wurde aktualisiert." "$alt_v" "$neu_v"
    erneuere_mich
    return 0
  fi

  log "Die neue Version startet nicht. Gehe zurück auf ${alt_v:-?} …"
  docker logs --tail 40 "$(container_von)" 2>&1 | sed 's/^/  | /' || true
  echo "$neu_id" > "$FEHLGESCHLAGEN"
  compose stop "$DIENST" || true
  if [ -z "$alt_id" ]; then
    schreibe_status fehler "Die neue Version ${neu_v:-?} startet nicht. Es gab keine alte zum Zurückgehen." "" "$neu_v"
    return 1
  fi
  stelle_wieder_her "$sicherung"
  docker tag "$alt_id" "$bild"
  if compose up -d --no-deps --pull never --force-recreate "$DIENST" && warte_auf_gesund; then
    log "Zurück auf ${alt_v:-?}, die Datenbanken sind wie vor dem Versuch."
    schreibe_status zurueckgesetzt "Die neue Version ${neu_v:-?} startete nicht. Merici läuft wieder mit ${alt_v:-?}." "$alt_v" "$neu_v"
    return 1
  fi
  log "Auch die alte Version startet nicht. Bitte von Hand prüfen (docker compose logs $DIENST)."
  schreibe_status fehler "Weder die neue noch die alte Version startet. Bitte von Hand prüfen." "$alt_v" "$neu_v"
  return 1
}

# Hat sich das Image des Aktualisierers selbst geändert, ersetzt ein kurzlebiger Helfer-Container diesen Container.
# (Er selbst kann das nicht, er würde sich mitten im Befehl beenden.)
erneuere_mich() {
  ich_bild="$(docker inspect -f '{{.Config.Image}}' "$ICH")"
  ich_id="$(docker inspect -f '{{.Image}}' "$ICH")"
  compose pull --quiet aktualisierer >/dev/null 2>&1 || return 0
  neu="$(docker image inspect -f '{{.Id}}' "$ich_bild" 2>/dev/null || true)"
  [ -n "$neu" ] && [ "$neu" != "$ich_id" ] || return 0
  log "Neue Version des Aktualisierers, ersetze mich …"
  docker run -d --rm --name "${PROJEKT}-aktualisierer-erneuern" -v /var/run/docker.sock:/var/run/docker.sock \
    -v "$HOST_DIR:/installation" -v "$HOST_DIR:$HOST_DIR" --entrypoint sh "$ich_bild" \
    -c "sleep 2; docker compose -p '$PROJEKT' --project-directory '$HOST_DIR' $ARGS up -d --no-deps --pull never aktualisierer" >/dev/null || true
}

dauerbetrieb() {
  if [ "$MODUS" = aus ]; then
    log "Automatische Aktualisierung ist aus (MERICI_UPDATE=aus). Von Hand: docker exec <container> aktualisierer jetzt"
    schreibe_status aus "Automatische Aktualisierung ist aus." "" ""
    while :; do sleep 3600 & wait $! || true; done
  fi
  log "Bereit: $(naechster_lauf) (Zeitzone ${TZ:-UTC}), Projekt $PROJEKT, Ordner $HOST_DIR."
  [ -f "$STATUS" ] || schreibe_status bereit "Wartet auf den ersten Lauf." "" ""
  zuletzt=""
  while :; do
    heute="$(date +%F)"; jetzt="$(date +%H:%M)"; wt="$(date +%u)"
    if [ "$jetzt" = "$ZEIT" ] && [ "$zuletzt" != "$heute" ]; then
      if [ "$MODUS" = taeglich ] || [ "$wt" = "$TAG_NR" ]; then
        zuletzt="$heute"
        aktualisiere || true
      fi
    fi
    # im Hintergrund schlafen, damit „docker stop“ sofort wirkt (trap unten)
    sleep 20 & wait $! || true
  done
}

trap 'rmdir "$SPERRE" 2>/dev/null; exit 0' TERM INT
pruefe_einstellungen
case "${1:-}" in
  status) cat "$STATUS" 2>/dev/null || echo "Noch kein Lauf." ;;
  jetzt) richte_projekt_ein; aktualisiere ;;
  ""|dauerbetrieb) [ "$MODUS" = aus ] || richte_projekt_ein; dauerbetrieb ;;
  *) echo "Aufruf: aktualisierer [jetzt|status]" >&2; exit 2 ;;
esac
