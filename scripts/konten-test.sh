#!/usr/bin/env bash
# Betrieb des Kontos im TESTSYSTEM (Plan einheitliche Anmeldung, Paket 5c, Übersichten Runde 4, Nr. 21): führt die Befehle
# „merici-daten konten-*“ gegen einen übergebenen Testcontainer aus. Eigenes Skript statt Unterkommando von deploy-merici.sh: Es kennt
# keinen Produktionsmodus (kein update, umstellen, zurueck), braucht keine MERICI_GESAMT_*-Werte und nimmt Name, Ordner und Port als Parameter.
#   scripts/konten-test.sh [--trocken] [--name N] [--ordner D] [--port P] [--tty] <modus> [befehl [argumente …]]
#
#   pruefen                 nur die Schutzprüfungen gegen den Server, ändert nichts
#   live <befehl> [arg …]   Befehl bei LAUFENDEM Testcontainer (docker exec): nur konten-trennen, -zusammenfuehren, -sperren, -entsperren,
#                           -bereinigen, -auskunft, -loeschen, -protokoll, -abmeldungen-anwenden, -inventar, -pruefen, -export, checkpoint, sichern (WAL und kurze
#                           Transaktionen), dazu die Trockenläufe von -import (mit --trocken), -zurueck und -wiederanwenden (ohne --ausfuehren). Der Echtlauf dieser
#                           drei braucht den Stillstand (das Werkzeug verweigert ihn ohnehin, solange die Datei offen ist; das Skript lässt ihn gar nicht erst durch)
#   stillstand <befehl> …   Container anhalten, den Befehl in einem zweiten Gefäß mit demselben Datenordner ausführen (ohne Netz), Container
#                           wieder starten (auch nach einem Fehler), Probe bis „gesund“: konten-verknuepfen, -zurueck, -export, -import,
#                           -wiederanwenden, -abmeldungen-anwenden, -bereinigen, sichern, checkpoint
# konten-verknuepfen: Der Echtlauf braucht ausdrücklich --ausfuehren (Abweichung vom Plan, der „ohne --trocken“ nennt: sicherer, ohne das Flag läuft
# immer nur der Trockenlauf auf einer Kopie). Beispiel: stillstand konten-verknuepfen --ausfuehren --vergleiche-mit <Bericht-des-Trockenlaufs>
# --tty: interaktiv (Passphrase von konten-export, -import und -zurueck wird eingegeben, nie als Argument übergeben)
# --passphrase-stdin (Argument des Befehls): Das Werkzeug liest die Passphrase aus der ersten Zeile der Standardeingabe; das Skript reicht sie mit
#   docker run -i (ohne Terminal) bis ins zweite Gefäß durch. Nur die letzte ssh-Verbindung bekommt die Standardeingabe, alle Prüfungen davor nicht (ssh -n).
# konten-zurueck --ausfuehren: bricht vor dem Anhalten ab, wenn der Container oder seine .env KONTO_SCHICHT auf einen Wert der Menge „an“ aus
#   packages/kern/server/konto/schalter.ts hat (an, ein, ja, true, 1, on; Groß- und Kleinschreibung, Leerzeichen, Anführungszeichen, „export“ und
#   Kommentarrest egal) oder einen der beiden Orte nicht lesbar ist (nach dem Entfernen legte der Start des Containers das Schema leer neu an;
#   erst die Schicht ausschalten und den Container neu anlegen). Der Server liefert nur die Zeilen KONTO_SCHICHT=…, ausgewertet wird hier. Bei jedem Stillstand-Lauf muss der /data-Mount des
#   Testcontainers der Ordner <Ordner>/data sein, den das zweite Gefäß einhängt (sonst Abbruch vor dem Anhalten).
# --trocken druckt jeden ssh- und docker-Aufruf und führt keinen aus.
#
# Schutz der Produktion (alles gegen den Server, nicht gegen lokale Dateien; Negativtests in scripts/tests/konten-test.test.mjs):
# - Der Name muss mit „merici-“ beginnen und darf nie „merici“ sein. Der Container „merici“ wird nur LESEND angesprochen (docker inspect, docker port),
#   nie mit exec, stop, start, run, rm oder compose.
# - Im Ordner liegt die Marke .testinstallation, die .env nennt MERICI_NAME=<Name> und MERICI_PORT=<Port>; der Port-Parameter muss dazu passen.
# - <Ordner>/data ist nicht der /data-Mount des Containers „merici“, der Port nicht der veröffentlichte Port von „merici“.
# - Die Image-ID von „merici“ ist am Ende gleich wie vorher (sonst Alarm, Ausgang 3).
# - Die Argumente des Befehls dürfen nur Buchstaben, Ziffern und _ . : = , / + @ - enthalten (kein Shell-Zeichen läuft über ssh).
# Einstellungen: deploy.test.env (MERICI_TEST_HOST, MERICI_TEST_REMOTE_DIR, optional MERICI_TEST_DOCKER), gesucht im gemeinsamen Hauptordner
# des Repos wie beim Testsystem-Wrapper; die Datei der Produktion wird nie geladen.
set -euo pipefail

USAGE="Aufruf: scripts/konten-test.sh [--trocken] [--name N] [--ordner D] [--port P] [--tty] <pruefen|live|stillstand> [befehl [argumente …]]"
TROCKEN=0; TTY=0; NAME="merici-test"; ORDNER_ARG=""; PORT_ARG=""; MODUS=""; BEFEHL=()
while [ $# -gt 0 ]; do
  case "$1" in
    --trocken) TROCKEN=1 ;;
    --tty) TTY=1 ;;
    --name) [ $# -ge 2 ] || { echo "$USAGE" >&2; exit 2; }; NAME="$2"; shift ;;
    --ordner) [ $# -ge 2 ] || { echo "$USAGE" >&2; exit 2; }; ORDNER_ARG="$2"; shift ;;
    --port) [ $# -ge 2 ] || { echo "$USAGE" >&2; exit 2; }; PORT_ARG="$2"; shift ;;
    pruefen|live|stillstand) MODUS="$1"; shift; BEFEHL=("$@"); break ;;
    *) echo "$USAGE" >&2; exit 2 ;;
  esac
  shift
done
[ -n "$MODUS" ] || { echo "$USAGE" >&2; exit 2; }

# Name, Ordner und Port prüfen, bevor etwas geladen oder gefragt wird
case "$NAME" in
  merici) echo "✗ Der Name „merici“ ist die Produktion: dieses Skript arbeitet nur an Testinstallationen. Es wird nichts geändert." >&2; exit 1 ;;
esac
[[ "$NAME" =~ ^merici-[a-z0-9][a-z0-9-]*$ ]] || { echo "✗ Name „${NAME}“ nicht erlaubt: merici-… mit Kleinbuchstaben, Ziffern und Bindestrichen. Es wird nichts geändert." >&2; exit 1; }
[ -z "$PORT_ARG" ] || [[ "$PORT_ARG" =~ ^[0-9]{2,5}$ ]] || { echo "✗ Port „${PORT_ARG}“ ist keine Zahl." >&2; exit 1; }
[ -z "$ORDNER_ARG" ] || [[ "$ORDNER_ARG" =~ ^/[A-Za-z0-9_./-]+$ && "$ORDNER_ARG" != *..* ]] || { echo "✗ Ordner „${ORDNER_ARG}“ nicht erlaubt (absoluter Pfad ohne Sonderzeichen und ..)." >&2; exit 1; }

# Befehl: nur aus der Liste des Modus, Argumente ohne Shell-Zeichen
ERLAUBT_LIVE=" konten-trennen konten-zusammenfuehren konten-sperren konten-entsperren konten-bereinigen konten-auskunft konten-loeschen konten-protokoll konten-abmeldungen-anwenden konten-inventar konten-pruefen konten-export konten-import konten-zurueck konten-wiederanwenden checkpoint sichern "
ERLAUBT_STILLSTAND=" konten-verknuepfen konten-zurueck konten-export konten-import konten-wiederanwenden konten-abmeldungen-anwenden konten-bereinigen sichern checkpoint "
ARGS_TEXT=""
if [ "$MODUS" != pruefen ]; then
  [ ${#BEFEHL[@]} -ge 1 ] || { echo "✗ Es fehlt der Befehl. $USAGE" >&2; exit 2; }
  liste="$ERLAUBT_LIVE"; [ "$MODUS" = stillstand ] && liste="$ERLAUBT_STILLSTAND"
  case "$liste" in *" ${BEFEHL[0]} "*) ;; *) echo "✗ „${BEFEHL[0]}“ ist im Modus $MODUS nicht erlaubt (erlaubt:$liste)." >&2; exit 2 ;; esac
  for a in "${BEFEHL[@]}"; do
    [[ "$a" =~ ^[A-Za-z0-9_.:=,/+@-]+$ ]] || { echo "✗ Argument „${a}“ enthält ein nicht erlaubtes Zeichen." >&2; exit 2; }
    ARGS_TEXT="$ARGS_TEXT $a"
  done
  # Echtläufe von Import, Rückweg und Wiederanwenden gibt es nur im Stillstand (im Modus live nur die Trockenläufe)
  if [ "$MODUS" = live ]; then
    case "${BEFEHL[0]}" in
      konten-import) case "$ARGS_TEXT" in *" --trocken"*) ;; *) echo "✗ konten-import im Modus live nur mit --trocken (der Echtlauf braucht den Stillstand: Modus stillstand)." >&2; exit 2 ;; esac ;;
      konten-zurueck|konten-wiederanwenden) case "$ARGS_TEXT" in *" --ausfuehren"*) echo "✗ ${BEFEHL[0]} --ausfuehren braucht den Stillstand (Modus stillstand)." >&2; exit 2 ;; esac ;;
    esac
  fi
fi
FLAG_I=""
case "$ARGS_TEXT" in *" --passphrase-stdin"*) FLAG_I="-i" ;; esac
ZURUECK_ECHT=0
if [ "${BEFEHL[0]:-}" = konten-zurueck ]; then case "$ARGS_TEXT" in *" --ausfuehren"*) ZURUECK_ECHT=1 ;; esac; fi

cd "$(dirname "$0")/.."
HAUPT="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"
ENV_ORDNER="${MERICI_TEST_ENV_ORDNER:-$HAUPT}"
# Umgebung räumen: schon exportierte Werte (Shell-Profil, direnv, ein vergessenes Test-Terminal) haben sonst Vorrang vor der Datei
for v in $(compgen -e | grep -E '^(MERICI_|SCHULSERVER_|ANGELEKTRON_|NUTROTTO_|MUSIK_|DEMO_|DEPLOY_)' || true); do unset "$v"; done
export DEPLOY_ENV="$ENV_ORDNER/deploy.test.env"
if [ ! -f "$DEPLOY_ENV" ]; then
  echo "✗ $DEPLOY_ENV fehlt. Vorlage: deploy.test.example.env, kopieren nach deploy.test.env (nicht einchecken). Es wird nichts geändert." >&2
  exit 1
fi
[ "$TROCKEN" = 0 ] || export MERICI_TROCKEN=1
. scripts/deploy-env.sh
deploy_require MERICI_TEST_HOST MERICI_TEST_REMOTE_DIR
HOST="$MERICI_TEST_HOST"
REMOTE_DIR="${ORDNER_ARG:-${MERICI_TEST_REMOTE_DIR%/}}"; REMOTE_DIR="${REMOTE_DIR%/}"
case "$REMOTE_DIR" in /*) ;; *) echo "✗ Der Ordner muss ein absoluter Pfad sein." >&2; exit 1 ;; esac
case "$REMOTE_DIR" in /|/data|/srv|/srv/docker|/home|/root|/usr|/etc|/var) echo "✗ Ordner „${REMOTE_DIR}“ ist kein Ordner einer Testinstallation." >&2; exit 1 ;; esac
DOCKER="${MERICI_TEST_DOCKER:-sudo -n /usr/local/bin/docker}"

# Eine Stelle für jeden Zugriff auf den Server; im Trockenlauf wird nur gedruckt
remote() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; return 0; fi
  ssh -n -o BatchMode=yes "$HOST" "$@"
}
# Wie remote, aber die Standardeingabe dieses Skripts geht durch (die Passphrase von --passphrase-stdin): nur für den letzten Aufruf
remote_ein() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes "$HOST" "$@"
}

echo "→ Konten im Testsystem $NAME auf $HOST, Ordner $REMOTE_DIR${MERICI_TROCKEN:+ (Trockenlauf)}"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || { echo "✗ Docker auf $HOST nicht erreichbar." >&2; exit 1; }

# --- Schutzprüfungen (gegen den Server) ---
ENV="$REMOTE_DIR/.env"
remote "test -f '$REMOTE_DIR/.testinstallation'" || {
  echo "✗ $REMOTE_DIR trägt keine Marke .testinstallation: keine Testinstallation, dort wird nichts geändert." >&2; exit 1; }
remote "grep -qxE 'MERICI_NAME=$NAME' '$ENV' && grep -qE '^MERICI_PORT=[0-9]+\$' '$ENV'" || {
  echo "✗ $ENV hat nicht MERICI_NAME=$NAME und MERICI_PORT. Es wird nichts geändert." >&2; exit 1; }
PORT=""
if [ "$TROCKEN" = 1 ]; then
  PORT="${PORT_ARG:-0}"
  echo "  (Trockenlauf: Mount, Port und Image-ID von merici werden nur im echten Lauf verglichen)"
else
  PORT_ENV="$(remote "grep -E '^MERICI_PORT=' '$ENV' | tail -n 1 | cut -d= -f2-" | tr -d '\r\n "')"
  [ -n "$PORT_ENV" ] || { echo "✗ MERICI_PORT nicht lesbar. Es wird nichts geändert." >&2; exit 1; }
  if [ -n "$PORT_ARG" ] && [ "$PORT_ARG" != "$PORT_ENV" ]; then
    echo "✗ Port $PORT_ARG passt nicht zur .env des Testsystems ($PORT_ENV). Es wird nichts geändert." >&2; exit 1
  fi
  PORT="$PORT_ENV"
  ist="$(remote "p=\$($DOCKER inspect merici --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}' 2>/dev/null || true)
    if [ -n \"\$p\" ] && [ \"\$(readlink -f \"\$p\")\" = \"\$(readlink -f '$REMOTE_DIR/data')\" ]; then echo GLEICH; fi" | tr -d '\r\n ')"
  [ -z "$ist" ] || { echo "✗ $REMOTE_DIR/data ist der Datenordner des Produktionscontainers „merici“. Es wird nichts geändert." >&2; exit 1; }
  if [ -n "$(remote "$DOCKER port merici 8787/tcp 2>/dev/null | grep -E ':$PORT\$' || true")" ]; then
    echo "✗ Port $PORT ist der veröffentlichte Port des Produktionscontainers „merici“. Es wird nichts geändert." >&2; exit 1
  fi
fi
IMAGE_VORHER="$(remote "$DOCKER inspect merici --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
echo "✓ Schutzprüfungen in Ordnung."

fertig() {
  [ "$TROCKEN" = 1 ] && return 0
  local nachher
  nachher="$(remote "$DOCKER inspect merici --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
  if [ "$nachher" != "${IMAGE_VORHER:-}" ]; then
    echo "✗ ALARM: Das Image des Produktionscontainers „merici“ hat sich geändert (vorher ${IMAGE_VORHER:-keins}, nachher ${nachher:-keins}). Sofort prüfen." >&2
    exit 3
  fi
  echo "  Produktionscontainer „merici“ unverändert (Image-ID gleich)."
}
[ "$MODUS" != pruefen ] || { fertig; exit 0; }

TOOL="node --import tsx /repo/packages/kern/scripts/merici-daten.ts"
# Flags für docker run: mit Terminal -i -t, mit --passphrase-stdin (ohne Terminal) nur -i, sonst keine
RUN_FLAGS=""
if [ "$TTY" = 1 ]; then RUN_FLAGS="-i -t"; elif [ -n "$FLAG_I" ]; then RUN_FLAGS="-i"; fi

if [ "$MODUS" = live ]; then
  echo "→ $NAME läuft weiter:${ARGS_TEXT}"
  rc=0
  if [ "$TTY" = 1 ] && [ "$TROCKEN" = 0 ]; then
    ssh -o BatchMode=yes -t "$HOST" "$DOCKER exec -it $NAME $TOOL${ARGS_TEXT} --ordner /data" || rc=$?
  else
    remote_ein "$DOCKER exec ${FLAG_I:+$FLAG_I }$NAME $TOOL${ARGS_TEXT} --ordner /data" || rc=$?
  fi
  fertig
  exit "$rc"
fi

# konten-zurueck --ausfuehren: nie bei eingeschalteter Schicht (der Start legte das Schema leer neu an); geprüft wird der Container und seine .env.
# Der Server liefert nur die Zeilen „KONTO_SCHICHT=…“ (nie die übrige Umgebung mit Geheimnissen), die Auswertung läuft hier und liest den Wert wie
# schalter.ts (Menge AN: an, ein, ja, true, 1, on; Groß- und Kleinschreibung, Leerzeichen und Anführungszeichen egal) und wie dotenv (optionales
# export, Anführungszeichen, Kommentarrest; bei Wiederholung gilt die letzte Zeile). Kann der Container oder die .env nicht gelesen werden, bricht das Skript ab.
SCHICHT_AN=" an ein ja true 1 on "
konto_schicht_wert() {  # stdin: Zeilen aus .env oder docker inspect; Ausgabe: Wert der letzten Zeile KONTO_SCHICHT, normalisiert (klein, ohne Rand und Anführungszeichen)
  local zeile="" z
  while IFS= read -r z || [ -n "$z" ]; do
    z="${z%$'\r'}"
    case "$z" in
      *KONTO_SCHICHT*) if printf '%s\n' "$z" | grep -Eq '^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*='; then zeile="$z"; fi ;;
    esac
  done
  [ -n "$zeile" ] || return 0
  printf '%s\n' "$zeile" | sed -E \
    -e 's/^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*=[[:space:]]*//' \
    -e "s/^\"([^\"]*)\".*\$/\\1/" -e "s/^'([^']*)'.*\$/\\1/" \
    -e 's/^#.*$//' -e 's/[[:space:]]+#.*$//' \
    | tr -d "\"'" | tr '[:upper:]' '[:lower:]' | sed -E 's/^[[:space:]]+//; s/[[:space:]]+$//'
}
konto_schicht_an() { case "$SCHICHT_AN" in *" $1 "*) [ -n "$1" ] ;; *) return 1 ;; esac; }
if [ "$ZURUECK_ECHT" = 1 ] && [ "$TROCKEN" = 0 ]; then
  zeilen_container="$(remote "e=\$($DOCKER inspect $NAME --format '{{range .Config.Env}}{{println .}}{{end}}' 2>/dev/null) || exit 1; printf '%s\n' \"\$e\" | grep -E '^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*=' || true")" || {
    echo "✗ Die Umgebung von $NAME ist nicht lesbar: die Schicht lässt sich nicht prüfen. Es wird nichts geändert." >&2; exit 1; }
  zeilen_env="$(remote "grep -E '^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*=' '$ENV' || true")" || {
    echo "✗ $ENV ist nicht lesbar: die Schicht lässt sich nicht prüfen. Es wird nichts geändert." >&2; exit 1; }
  wert_container="$(printf '%s\n' "$zeilen_container" | konto_schicht_wert)"
  wert_env="$(printf '%s\n' "$zeilen_env" | konto_schicht_wert)"
  if konto_schicht_an "$wert_container" || konto_schicht_an "$wert_env"; then
    echo "✗ KONTO_SCHICHT ist in $NAME oder seiner .env noch „an“: nach dem Entfernen legte der Start das Schema leer neu an. Erst die Schicht ausschalten (KONTO_SCHICHT=aus) und den Container neu anlegen. Es wird nichts geändert." >&2
    exit 1
  fi
fi

# stillstand: anhalten, im zweiten Gefäß ausführen, in jedem Fall wieder starten, Probe
echo "→ $NAME wird angehalten (Stillstand aller Fächer), Befehl:${ARGS_TEXT}"
ABLAUF="set +e; cd '$REMOTE_DIR'
  IMG=\$($DOCKER inspect $NAME --format '{{.Config.Image}}' 2>/dev/null)
  [ -n \"\$IMG\" ] || { echo '✗ Container $NAME nicht gefunden.' >&2; exit 1; }
  uid=\$(stat -c %u data); gid=\$(stat -c %g data)
  src=\$($DOCKER inspect $NAME --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}' 2>/dev/null)
  [ -n \"\$src\" ] && [ \"\$(readlink -f \"\$src\")\" = \"\$(readlink -f \"\$PWD/data\")\" ] || { echo '✗ Der /data-Mount von $NAME ist nicht $REMOTE_DIR/data: es wird nichts angehalten.' >&2; exit 1; }
  $DOCKER stop $NAME >/dev/null 2>&1
  $DOCKER run --rm ${RUN_FLAGS:+$RUN_FLAGS }--network none -u \$uid:\$gid -v \"\$PWD/data:/data\" -e DATA_DIR=/data \"\$IMG\" $TOOL${ARGS_TEXT} --ordner /data
  rc=\$?
  $DOCKER start $NAME >/dev/null 2>&1 || { echo '✗ $NAME ließ sich nicht wieder starten.' >&2; exit 1; }
  ok=0
  for i in \$(seq 1 60); do
    s=\$($DOCKER inspect $NAME --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Running}}{{end}}' 2>/dev/null)
    case \"\$s\" in healthy|true) ok=1; break ;; esac
    sleep 2
  done
  [ \$ok = 1 ] || { echo '✗ $NAME ist nach dem Start nicht gesund geworden (Probe 2 Minuten).' >&2; exit 1; }
  echo \"  $NAME läuft wieder.\"
  exit \$rc"
rc=0
if [ "$TTY" = 1 ] && [ "$TROCKEN" = 0 ]; then
  ssh -o BatchMode=yes -t "$HOST" "$ABLAUF" || rc=$?
else
  remote_ein "$ABLAUF" || rc=$?
fi
fertig
exit "$rc"
