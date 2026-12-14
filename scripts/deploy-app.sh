#!/usr/bin/env bash
# Deploy einer App auf den Schulserver (Plesk, Docker): Datenbank sichern, Commit hochladen, dort bauen und neu starten.
#   scripts/deploy-app.sh mathe|physik|informatik|musik
#   (gleichwertig: apps/<app>/scripts/deploy-schulserver.sh; mehrere auf einmal: scripts/deploy-alle.sh)
#
# Server, Pfade und Adressen stehen in deploy.local.env im Wurzelordner (nicht eingecheckt, Vorlage: deploy.example.env).
# Auf dem Server bleiben REMOTE_DIR/.env, REMOTE_DIR/data/ und REMOTE_DIR/backup/ unangetastet.
#
# Schalter (Umgebungsvariablen):
#   ALLOW_DIRTY=1   nicht nachfragen, wenn es nicht committete Änderungen gibt (hochgeladen wird immer der letzte Commit)
#   SKIP_CHECK=1    lokale Typprüfung überspringen (z. B. direkt nach einem grünen check:alle)
#   KEEP_BACKUPS=n  so viele Datenbank-Sicherungen behalten (Vorgabe 20)
#
# Ablauf und Zeit: Die Typprüfung (tsc für Oberfläche und Server, plus lint:ui) läuft lokal, parallel zu Sicherung,
# Hochladen und dem Bau auf dem Server; im Container wird nur noch mit Vite gebaut (npm run build:docker). Der Container
# wird erst ausgetauscht, wenn Bau und Prüfung grün sind. Jeder Schritt meldet seine Dauer.
# Gebaut wird unter einer Sperre auf dem Server (flock), damit parallele Deploys (deploy-alle.sh) nacheinander bauen.
set -euo pipefail

APP_KEY="${1:-}"
# NAME (Compose-Projekt, Container, Image) und PREFIX (Variablen in deploy.local.env): alter Name aus Kompatibilität
case "$APP_KEY" in
  mathe)      NAME=mericimathe; PREFIX=MERICI;      LABEL="Merici Mathe" ;;
  physik)     NAME=angelektron; PREFIX=ANGELEKTRON; LABEL="Merici Physik" ;;
  informatik) NAME=nutrotto;    PREFIX=NUTROTTO;    LABEL="Merici Informatik" ;;
  musik)      NAME=mericimusik; PREFIX=MUSIK;       LABEL="Merici Musik" ;;
  *) echo "Aufruf: scripts/deploy-app.sh mathe|physik|informatik|musik" >&2; exit 2 ;;
esac
APP="apps/merici-$APP_KEY"
KEEP_BACKUPS="${KEEP_BACKUPS:-20}"

# Arbeitsverzeichnis = Monorepo-Wurzel (Build-Kontext); hochgeladen werden Wurzeldateien, packages/ und apps/<app>
cd "$(dirname "$0")/.."
. scripts/deploy-sperre.sh
deploy_nur_main   # Produktion: nur der Stand von main (Ausnahme für das Testsystem gibt es hier nicht)
. scripts/deploy-env.sh
REMOTE_VAR="${PREFIX}_REMOTE_DIR"; PUBLIC_VAR="${PREFIX}_PUBLIC_URL"
deploy_require SCHULSERVER_HOST "$REMOTE_VAR" "$PUBLIC_VAR" START_URL
HOST="$SCHULSERVER_HOST"
REMOTE_DIR="${REMOTE_DIR:-${!REMOTE_VAR}}"
PUBLIC_URL="${PUBLIC_URL:-${!PUBLIC_VAR}}"

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

# Zeitmessung je Schritt
T0=$SECONDS; T_STEP=$SECONDS
step() { echo "→ $*"; T_STEP=$SECONDS; }
done_step() { echo "  ($(( SECONDS - T_STEP )) s)"; }

# Hochgeladen wird genau der letzte Commit (git archive), nie halbfertige Änderungen aus dem Arbeitsordner
REV="$(git rev-parse --short HEAD)"
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "⚠ Im Arbeitsordner gibt es nicht committete Änderungen. Sie werden NICHT hochgeladen (es geht Commit $REV hoch)."
  if [ "${ALLOW_DIRTY:-}" != "1" ]; then
    printf "  Trotzdem deployen? [j/N] "
    read -r answer
    case "$answer" in j|J|ja|Ja) ;; *) echo "Abgebrochen."; exit 1 ;; esac
  fi
fi

# Das Dockerfile kopiert vor „npm ci“ nur die Manifeste der Pakete; ein neues Paket unter packages/ muss dort ergänzt werden
for manifest in packages/*/package.json; do
  grep -q "COPY $manifest " "$APP/Dockerfile" || { echo "✗ $APP/Dockerfile kopiert $manifest nicht vor npm ci (neues Paket?). Bitte ergänzen." >&2; exit 1; }
done

# 1. Lokale Typprüfung im Hintergrund (läuft, während gesichert, hochgeladen und auf dem Server gebaut wird).
#    Geprüft wird der Arbeitsordner; steckt ein Fehler nur in nicht committeten Dateien, hilft SKIP_CHECK=1.
CHECK_LOG=""; CHECK_PID=""
if [ "${SKIP_CHECK:-}" != "1" ]; then
  CHECK_LOG="$(mktemp "${TMPDIR:-/tmp}/deploy-check-$APP_KEY.XXXXXX")"
  ( cd "$APP" && npm run -s lint:ui && npx tsc --noEmit && npx tsc --noEmit -p server ) >"$CHECK_LOG" 2>&1 &
  CHECK_PID=$!
  echo "→ Typprüfung läuft lokal im Hintergrund …"
fi
# Bricht der Deploy vorher ab, die Typprüfung mitsamt ihren Kindprozessen beenden
kill_tree() { local child; for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done; kill "$1" 2>/dev/null || true; }
trap '[ -n "$CHECK_PID" ] && kill_tree "$CHECK_PID"; [ -n "$CHECK_LOG" ] && rm -f "$CHECK_LOG"' EXIT
check_wait() {
  [ -n "$CHECK_PID" ] || return 0
  T_CHECK=$SECONDS
  if wait "$CHECK_PID"; then
    echo "✓ Typprüfung in Ordnung (gewartet: $(( SECONDS - T_CHECK )) s)."
    rm -f "$CHECK_LOG"; CHECK_PID=""
  else
    echo "✗ Typprüfung fehlgeschlagen, der Container wird nicht ausgetauscht. Der alte Stand läuft weiter." >&2
    tail -n 40 "$CHECK_LOG" >&2
    echo "  Steckt der Fehler nur in nicht committeten Dateien: SKIP_CHECK=1 vor den Befehl setzen." >&2
    exit 1
  fi
}

step "Prüfe SSH-Verbindung zu $HOST …"
remote true || { echo "✗ Keine SSH-Verbindung zu $HOST." >&2; exit 1; }
remote "test -f '$REMOTE_DIR/.env'" || { echo "✗ $REMOTE_DIR/.env fehlt auf dem Server (Vorlage: .env.example)." >&2; exit 1; }
# Nach der Umstellung auf den gemeinsamen Container (scripts/deploy-merici.sh) ist der alte Ordner stillgelegt
if remote "test -e '$REMOTE_DIR/STILLGELEGT'"; then
  echo "✗ $LABEL läuft im gemeinsamen Container ($REMOTE_DIR/STILLGELEGT). Deploy mit scripts/deploy-merici.sh. Nichts geändert." >&2; exit 1
fi
done_step

step "Sichere die Datenbank (vor möglichen Schema-Änderungen) …"
remote "set -e; mkdir -p '$REMOTE_DIR/backup'; chmod 700 '$REMOTE_DIR/backup'
  stamp=\$(date +%Y%m%d-%H%M%S)
  if docker inspect -f '{{.State.Running}}' $NAME 2>/dev/null | grep -q true; then
    docker exec $NAME node -e \"new (require('node:sqlite').DatabaseSync)('/data/$NAME.sqlite').exec(\\\"VACUUM INTO '/data/deploy-backup.sqlite'\\\")\"
    mv '$REMOTE_DIR/data/deploy-backup.sqlite' \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
    chmod 640 \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
  elif [ -f '$REMOTE_DIR/data/$NAME.sqlite' ]; then
    cp '$REMOTE_DIR/data/$NAME.sqlite' \"$REMOTE_DIR/backup/vor-deploy-\$stamp.sqlite\"
  fi
  ls -1t '$REMOTE_DIR'/backup/vor-deploy-*.sqlite 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -f
  echo \"  Sicherung: backup/vor-deploy-\$stamp.sqlite\""
done_step

# Versionsvermerk im Kontomenü (packages/kern/build-info.ts liest apps/<app>/build-info.json, auf dem Server gibt es kein .git)
BUILD_JSON="{\"rev\":\"$REV\",\"commitAt\":\"$(git log -1 --format=%cI)\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"

step "Lade Commit $REV ($(git log -1 --format=%s | cut -c1-70)) nach $REMOTE_DIR/app hoch …"
# Auf dem Server entsteht REMOTE_DIR/app/ = Teilmenge des Monorepos (package.json, package-lock.json, .dockerignore, packages/, apps/<app>/).
# Erst nach app.new (daraus wird gebaut), getauscht wird erst, wenn Bau und Typprüfung grün sind.
git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" \
  ":(exclude)$APP/docs" ":(exclude)$APP/Didaktik" ":(exclude)$APP/Jahrgang-*" ":(exclude)$APP/scratch*" ":(exclude)$APP/.claude" \
  | remote "rm -rf '$REMOTE_DIR/app.new' && mkdir -p '$REMOTE_DIR/app.new' && tar xzf - -C '$REMOTE_DIR/app.new' && echo '$REV' > '$REMOTE_DIR/app.new/.deployed-rev' && echo '$BUILD_JSON' > '$REMOTE_DIR/app.new/$APP/build-info.json'"
done_step

# 4. Bauen auf dem Server, während die Typprüfung lokal noch läuft. Gebaut wird aus app.new unter dem Zwischennamen
#    <name>:kandidat (docker build statt compose: compose würde direkt <name>:latest überschreiben). Erst wenn Bau UND
#    Typprüfung grün sind, wird kandidat zu latest und der Container ausgetauscht; vorher kann kein ungeprüftes Image
#    live gehen (auch nicht durch ein späteres „docker compose up -d“).
#    Sperre (flock, falls vorhanden): parallele Deploys (deploy-alle.sh) bauen nacheinander.
#    Aufgeräumt werden nur Images, die älter als 3 Tage sind: Die Zwischenstufen des letzten Baus (npm ci) bleiben so im
#    Cache. Die Typst-Stufe trägt das Label schulplattform.keep=typst und bleibt immer (sie entsteht nur einmal).
step "Baue auf dem Server (parallel zur Typprüfung) …"
BUILD_STATUS="$(mktemp "${TMPDIR:-/tmp}/deploy-build-$APP_KEY.XXXXXX")"
(
  if remote "set -e; cd '$REMOTE_DIR/app.new'; LOCK=''; if command -v flock >/dev/null 2>&1; then LOCK='flock /tmp/schulplattform-build.lock'; fi
    \$LOCK docker build -f $APP/Dockerfile --build-arg VITE_START_URL='$START_URL' -t $NAME:kandidat ."; then
    echo ok > "$BUILD_STATUS"
  else
    echo fehler > "$BUILD_STATUS"
  fi
) &
BUILD_PID=$!
trap '[ -n "$CHECK_PID" ] && kill_tree "$CHECK_PID"; [ -n "${BUILD_PID:-}" ] && kill_tree "$BUILD_PID"; [ -n "$CHECK_LOG" ] && rm -f "$CHECK_LOG"; rm -f "$BUILD_STATUS"' EXIT

check_wait
wait "$BUILD_PID" || true
BUILD_PID=""
if [ "$(cat "$BUILD_STATUS")" != ok ]; then
  echo "✗ Bauen fehlgeschlagen (siehe oben). Der bisherige Container läuft unverändert weiter." >&2
  exit 1
fi
done_step

step "Tausche den Container aus …"
# Fester Compose-Projektname (-p): ohne ihn hießen alle Projekte nach dem Ordner „app“, und --remove-orphans entfernte die
# Container der anderen Apps (31.10.2026). --no-build: das Image ist schon gebaut (kandidat → latest).
# STILLGELEGT noch einmal unmittelbar vor dem Austausch: eine Umstellung kann während Bau und Typprüfung begonnen haben
if ! remote "set -e; if [ -e '$REMOTE_DIR/STILLGELEGT' ]; then echo '  ✗ Inzwischen stillgelegt (gemeinsamer Container), kein Austausch.' >&2; rm -rf '$REMOTE_DIR/app.new'; exit 1; fi
  rm -rf '$REMOTE_DIR/app' && mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'; cd '$REMOTE_DIR/app'
  docker tag $NAME:kandidat $NAME:latest
  env START_URL='$START_URL' docker compose -p $NAME -f $APP/docker-compose.yml --env-file ../.env up -d --no-build --remove-orphans
  docker image prune -f --filter 'until=72h' --filter 'label!=schulplattform.keep=typst' >/dev/null || echo '  (Aufräumen alter Images nicht möglich, Deploy geht weiter)'"; then
  echo "✗ Austausch fehlgeschlagen (siehe oben)." >&2
  exit 1
fi
done_step

if [ "$APP_KEY" = physik ]; then
  # KI-Freitext: Merici Physik in das Docker-Netz der KI-Schnittstelle hängen (ANGELEKTRON_KI_NETZ in deploy.local.env), falls gesetzt und vorhanden
  KI_NETZ="${KI_NETZ:-${ANGELEKTRON_KI_NETZ:-}}"
  if [ -n "$KI_NETZ" ]; then
    remote "if docker network inspect '$KI_NETZ' >/dev/null 2>&1; then docker network connect '$KI_NETZ' $NAME 2>/dev/null || true; echo '  Im Netz $KI_NETZ (KI-Schnittstelle).'; fi"
  fi
fi

# 3. Bereit, sobald die App selbst antwortet (alle 2 s); der Docker-Healthcheck prüft erst nach 30 s zum ersten Mal
step "Warte, bis die App antwortet …"
for _ in $(seq 1 60); do
  code=$(curl -s -o /dev/null -m 5 -w '%{http_code}' "$PUBLIC_URL/api/config" || true)
  running=$(remote "docker inspect -f '{{.State.Running}}' $NAME" 2>/dev/null || true)
  if [ "$code" = "200" ] && [ "$running" = "true" ]; then
    done_step
    echo "✓ $LABEL läuft ($PUBLIC_URL, Commit $REV). Gesamt: $(( SECONDS - T0 )) s."
    remote "docker logs --tail 12 $NAME"
    exit 0
  fi
  sleep 2
done
echo "✗ $LABEL antwortet nicht. Logs:" >&2
remote "docker logs --tail 50 $NAME" >&2
exit 1
