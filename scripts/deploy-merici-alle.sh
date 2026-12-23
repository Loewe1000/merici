#!/usr/bin/env bash
# Deploy des gemeinsamen Containers (apps/merici-alle: alle Fächer unter einer Adresse, ein Prozess, eine Datei merici.sqlite)
# per SSH auf einen Docker-Host: letzten Commit hochladen, dort als Kandidat bauen, sichern, austauschen, prüfen.
#   scripts/deploy-merici-alle.sh
# Den eigenen Server (mit Umstellung von den einzelnen Fach-Containern) übernimmt scripts/deploy-merici.sh, die Demo
# scripts/deploy-demo.sh; beide rufen dieses Skript.
#
# Einstellungen in deploy.local.env (Vorlage: deploy.example.env), schon gesetzte Umgebungsvariablen haben Vorrang:
#   MERICI_ALLE_HOST         SSH-Ziel (Alias aus ~/.ssh/config), z. B. synology
#   MERICI_ALLE_REMOTE_DIR   Ordner auf dem Host, z. B. /volume1/docker/merici
#   MERICI_ALLE_DOCKER       Docker-Aufruf auf dem Host (Vorgabe: „sudo -n /usr/local/bin/docker“ wie auf der Synology,
#                            auf einem Linux-Server mit Docker-Gruppe oder als root einfach „docker“)
#   MERICI_ALLE_KI_NETZ      optional: Docker-Netz einer KI-Schnittstelle (Physik-Freitext), in das der Container kommt
#
# Einmalig auf dem Host MERICI_ALLE_REMOTE_DIR/.env anlegen (Vorlage apps/merici-alle/.env.example), mindestens
#   PUBLIC_URL=https://merici.meine-schule.de   (ohne Fach)
#   SESSION_SECRET=<openssl rand -hex 32>        (empfohlen; oder je Fach MATHE__SESSION_SECRET=… usw.)
# Fehlen MERICI_UID/MERICI_GID, trägt das Skript den Besitzer von data/ ein (Synology meist 1024 und 100), dazu
# MERICI_NAME=merici, falls nicht gesetzt. Den Port wählt MERICI_PORT (Vorgabe 8787), dorthin zeigt der Reverse-Proxy.
#
# Schalter (Umgebungsvariablen):
#   SCHRITTE="bauen starten"  Vorgabe beides. bauen = prüfen, hochladen, Kandidat bauen (der laufende Container bleibt);
#                             starten = sichern, Kandidat → latest, austauschen, Healthcheck und Probe je Fach.
#   SKIP_CHECK=1              lokale Typprüfung überspringen (die Prüfung in GitHub hat diesen Commit schon gezeigt)
#   KEEP_BACKUPS=n            so viele Sicherungen behalten (Vorgabe 30)
#
# Hochgeladen wird genau der letzte Commit (git archive), nie halbfertige Änderungen. .env und data/ auf dem Host bleiben
# unangetastet. Liegt REMOTE_DIR/STILLGELEGT auf dem Host (nach scripts/deploy-merici.sh zurueck), bricht das Skript ab.
set -euo pipefail

cd "$(dirname "$0")/.."
. scripts/deploy-sperre.sh
deploy_nur_main test   # nur von main; einzige Ausnahme: das Testsystem (scripts/deploy-merici-test.sh), siehe deploy-sperre.sh
. scripts/deploy-env.sh
deploy_require MERICI_ALLE_HOST MERICI_ALLE_REMOTE_DIR
HOST="$MERICI_ALLE_HOST"
REMOTE_DIR="$MERICI_ALLE_REMOTE_DIR"
DOCKER="${MERICI_ALLE_DOCKER:-sudo -n /usr/local/bin/docker}"
KI_NETZ="${MERICI_ALLE_KI_NETZ:-}"
SCHRITTE="${SCHRITTE:-bauen starten}"
KEEP_BACKUPS="${KEEP_BACKUPS:-30}"
APP=apps/merici-alle
FAECHER_APPS="apps/merici-mathe apps/merici-physik apps/merici-informatik apps/merici-musik apps/merici-deutsch apps/merici-englisch apps/merici-franzoesisch apps/merici-spanisch apps/merici-latein"

# MERICI_TROCKEN=1 (nur über scripts/deploy-merici-test.sh --trocken): jeden Befehl nur drucken, nichts ausführen, nichts hochladen
remote() {
  if [ "${MERICI_TROCKEN:-}" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes "$HOST" "$@"
}
schritt() { case " $SCHRITTE " in *" $1 "*) return 0 ;; *) return 1 ;; esac; }
T0=$SECONDS

REV="$(git rev-parse --short HEAD)"
if schritt bauen && [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "⚠ Nicht committete Änderungen werden NICHT hochgeladen (es geht Commit $REV hoch)."
fi

echo "→ Prüfe SSH und Docker auf $HOST …"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || {
  echo "✗ Docker auf $HOST nicht erreichbar (Synology: sudo-Regel für Docker, siehe apps/merici-mathe/docs/DEPLOY-SYNOLOGY.md, Schritt 4)." >&2; exit 1; }
if [ "${MERICI_TROCKEN:-}" != 1 ] && remote "test -e '$REMOTE_DIR/STILLGELEGT'"; then
  echo "✗ $REMOTE_DIR ist stillgelegt (Datei STILLGELEGT, siehe scripts/deploy-merici.sh). Nichts geändert." >&2; exit 1
fi
remote "test -f '$REMOTE_DIR/.env'" || {
  echo "✗ $REMOTE_DIR/.env fehlt auf $HOST. Vorlage: apps/merici-alle/.env.example (siehe Kopf dieses Skripts)." >&2; exit 1; }
remote "grep -qE '^PUBLIC_URL=.+' '$REMOTE_DIR/.env'" || { echo "✗ PUBLIC_URL fehlt in $REMOTE_DIR/.env auf $HOST." >&2; exit 1; }
# Ohne SESSION_SECRET nutzt jedes Fach das selbst erzeugte Geheimnis aus seiner Datenbank (nach einer Übernahme mitgenommen)
remote "grep -qE '^([A-Z]+__)?SESSION_SECRET=.+' '$REMOTE_DIR/.env'" || \
  echo "  Hinweis: kein SESSION_SECRET in $REMOTE_DIR/.env, die Fächer nutzen ihr Geheimnis aus der Datenbank."
# Geheimnis der Codes für alle Fächer wie beim Start (faecher.mjs kontoCodeGeheimnisLage), aber VOR dem Bauen, damit der laufende Container bleibt:
#   - KONTO_CODE_GEHEIMNIS gesetzt, aber kürzer als 32 Zeichen: der Start bräche ab.
#   - KONTO_SCHICHT an, mindestens zwei Fächer, KONTO_SITZUNG in irgendeinem Fach an, aber weder KONTO_CODE_GEHEIMNIS noch ein gemeinsames
#     SESSION_SECRET: der Start bräche ab.
# Der Server liefert nur die Länge des Geheimnisses, ob es ein gemeinsames SESSION_SECRET gibt, und die Zeilen der Schalter, nie einen geheimen Wert.
. scripts/konten-schicht.sh   # konto_env_wert, konto_schicht_an
if [ "${MERICI_TROCKEN:-}" != 1 ]; then
  lage="$(remote "bash -s -- '$REMOTE_DIR/.env'" <<'SERVER'
f="$1"
wert="$(grep -E '^[[:space:]]*(export[[:space:]]+)?KONTO_CODE_GEHEIMNIS[[:space:]]*=' "$f" | tail -n 1 | tr -d '\r' \
  | sed -E 's/^[[:space:]]*(export[[:space:]]+)?KONTO_CODE_GEHEIMNIS[[:space:]]*=[[:space:]]*//' \
  | sed -E "s/^\"([^\"]*)\".*\$/\1/; s/^'([^']*)'.*\$/\1/; s/^#.*\$//; s/[[:space:]]+#.*\$//; s/[[:space:]]+\$//")"
echo "GEHEIMNIS_LAENGE=${#wert}"
if grep -qE '^[[:space:]]*(export[[:space:]]+)?SESSION_SECRET[[:space:]]*=[[:space:]]*[^[:space:]#]' "$f"; then echo "SESSION_GEMEINSAM=1"; else echo "SESSION_GEMEINSAM=0"; fi
grep -E '^[[:space:]]*(export[[:space:]]+)?(KONTO_SCHICHT|([A-Z]+__)?KONTO_SITZUNG|FAECHER)[[:space:]]*=' "$f" || true
SERVER
)" || { echo "✗ $REMOTE_DIR/.env ist nicht lesbar. Nichts geändert." >&2; exit 1; }
  geheim_laenge="$(printf '%s\n' "$lage" | sed -n 's/^GEHEIMNIS_LAENGE=//p' | head -n 1)"
  session_gemeinsam="$(printf '%s\n' "$lage" | sed -n 's/^SESSION_GEMEINSAM=//p' | head -n 1)"
  schicht_an=0; sitzung_an=0
  konto_schicht_an "$(printf '%s\n' "$lage" | konto_env_wert KONTO_SCHICHT)" && schicht_an=1
  for n in $(printf '%s\n' "$lage" | sed -nE 's/^[[:space:]]*(export[[:space:]]+)?(([A-Z]+__)?KONTO_SITZUNG)[[:space:]]*=.*/\2/p' | sort -u); do
    konto_schicht_an "$(printf '%s\n' "$lage" | konto_env_wert "$n")" && sitzung_an=1
  done
  faecher_wert="$(printf '%s\n' "$lage" | konto_env_wert FAECHER)"
  faecher_zahl="$(printf '%s\n' "${faecher_wert:-mathe,physik,informatik}" | tr ',' '\n' | grep -c '[^[:space:]]' || true)"
  if [ "${geheim_laenge:-0}" -gt 0 ] && [ "${geheim_laenge:-0}" -lt 32 ]; then
    echo "✗ KONTO_CODE_GEHEIMNIS in $REMOTE_DIR/.env ist kürzer als 32 Zeichen: der neue Container startete nicht. Längeren Wert setzen (danach nie mehr ändern). Nichts geändert." >&2
    exit 1
  fi
  if [ "$schicht_an" = 1 ] && [ "$sitzung_an" = 1 ] && [ "${faecher_zahl:-0}" -ge 2 ] && [ "${geheim_laenge:-0}" = 0 ] && [ "$session_gemeinsam" != 1 ]; then
    echo "✗ KONTO_SCHICHT und KONTO_SITZUNG sind in $REMOTE_DIR/.env an, aber KONTO_CODE_GEHEIMNIS fehlt (und es gibt kein gemeinsames SESSION_SECRET). Erst KONTO_CODE_GEHEIMNIS setzen (mindestens 32 Zeichen, danach nie mehr ändern). Nichts geändert." >&2
    exit 1
  fi
fi

# Auf einem anderen Zweig als main nur für eine Testinstallation: der Server muss das bestätigen (vor jedem Schreibzugriff)
deploy_testmarke_pruefen "$REMOTE_DIR"

# MERICI_UID/GID: Besitzer von data/ (der Container läuft als dieser Nutzer, sonst darf er die Datenbank nicht schreiben)
remote "set -e; cd '$REMOTE_DIR'; mkdir -p data backup; chmod 700 backup
  [ -z \"\$(tail -c 1 .env)\" ] || echo >> .env
  for kv in MERICI_NAME=merici MERICI_UID=\$(stat -c %u data) MERICI_GID=\$(stat -c %g data); do
    grep -q \"^\${kv%%=*}=\" .env || { printf '%s\\n' \"\$kv\" >> .env; echo \"  .env: \$kv ergänzt\"; }
  done"
wert() { remote "grep -E '^$1=' '$REMOTE_DIR/.env' | tail -n 1 | cut -d= -f2- | tr -d '\"'"; }
NAME="$(wert MERICI_NAME)"; NAME="${NAME:-merici}"
[ "${MERICI_TROCKEN:-}" != 1 ] || NAME="${MERICI_NAME:-merici}"
# Auf einem anderen Zweig als main darf es nie der Produktionsname sein (Docker-Befehle träfen sonst den Produktionscontainer)
if deploy_testlauf && [ "$NAME" != merici-test ]; then echo "✗ Auf diesem Zweig nur mit MERICI_NAME=merici-test (gefunden: $NAME). Nichts geändert." >&2; exit 1; fi

if schritt bauen; then
  # Das Dockerfile kopiert vor „npm ci“ nur die Manifeste der Pakete; ein neues Paket unter packages/ muss dort ergänzt werden
  for manifest in packages/*/package.json; do
    grep -q "COPY $manifest " "$APP/Dockerfile" || { echo "✗ $APP/Dockerfile kopiert $manifest nicht vor npm ci (neues Paket?)." >&2; exit 1; }
  done

  [ "${MERICI_TROCKEN:-}" != 1 ] || SKIP_CHECK=1
  # Lokale Typprüfung aller Fächer im Hintergrund, während hochgeladen und gebaut wird
  CHECK_LOG=""; CHECK_PID=""; BUILD_PID=""
  kill_tree() { local child; for child in $(pgrep -P "$1" 2>/dev/null); do kill_tree "$child"; done; kill "$1" 2>/dev/null || true; }
  trap '[ -n "$CHECK_PID" ] && kill_tree "$CHECK_PID"; [ -n "$BUILD_PID" ] && kill_tree "$BUILD_PID"; [ -n "$CHECK_LOG" ] && rm -f "$CHECK_LOG"' EXIT
  if [ "${SKIP_CHECK:-}" != "1" ]; then
    CHECK_LOG="$(mktemp "${TMPDIR:-/tmp}/deploy-check-merici.XXXXXX")"
    (
      set -e
      for a in $FAECHER_APPS; do
        ( cd "$a" && npm run -s lint:ui && npx tsc --noEmit && npx tsc --noEmit -p server ) &
      done
      for job in $(jobs -p); do wait "$job"; done
    ) >"$CHECK_LOG" 2>&1 &
    CHECK_PID=$!
    echo "→ Typprüfung aller Fächer läuft lokal im Hintergrund …"
  fi

  echo "→ Lade Commit $REV hoch …"
  BUILD_JSON="{\"rev\":\"$REV\",\"commitAt\":\"$(git log -1 --format=%cI)\",\"deployedAt\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}"
  # shellcheck disable=SC2086
  git archive --format=tar.gz HEAD -- package.json package-lock.json .dockerignore packages "$APP" $FAECHER_APPS \
      ":(exclude)apps/merici-mathe/docs" ":(exclude)apps/merici-physik/docs" ":(exclude)apps/merici-informatik/docs" ":(exclude)apps/merici-musik/docs" \
    | remote "set -e; rm -rf '$REMOTE_DIR/app.new'; mkdir -p '$REMOTE_DIR/app.new'; tar xzf - -C '$REMOTE_DIR/app.new';
              for a in $FAECHER_APPS; do echo '$BUILD_JSON' > '$REMOTE_DIR/app.new/'\$a/build-info.json; done
              echo '$REV' > '$REMOTE_DIR/app.new/.kandidat-rev'"

  # Gebaut wird als <name>:kandidat (docker build statt compose: compose überschriebe direkt <name>:latest). Der laufende
  # Container bleibt dabei unberührt; latest wird der Kandidat erst im Schritt „starten“.
  echo "→ Baue $NAME:kandidat (beim ersten Mal einige Minuten) …"
  BUILD_STATUS="$(mktemp "${TMPDIR:-/tmp}/deploy-build-merici.XXXXXX")"
  (
    if remote "set -e; cd '$REMOTE_DIR/app.new'; LOCK=''; if command -v flock >/dev/null 2>&1; then LOCK='flock /tmp/schulplattform-build.lock'; fi
      \$LOCK $DOCKER build -f $APP/Dockerfile -t $NAME:kandidat ."; then echo ok > "$BUILD_STATUS"; else echo fehler > "$BUILD_STATUS"; fi
  ) &
  BUILD_PID=$!
  if [ -n "$CHECK_PID" ]; then
    if wait "$CHECK_PID"; then echo "✓ Typprüfung in Ordnung."; rm -f "$CHECK_LOG"; CHECK_LOG=""; CHECK_PID=""
    else
      CHECK_PID=""
      echo "✗ Typprüfung fehlgeschlagen, es wird nichts ausgetauscht. Der bisherige Stand läuft weiter." >&2
      tail -n 40 "$CHECK_LOG" >&2; exit 1
    fi
  fi
  wait "$BUILD_PID" || true; BUILD_PID=""
  if [ "$(cat "$BUILD_STATUS")" != ok ]; then rm -f "$BUILD_STATUS"; echo "✗ Bauen fehlgeschlagen. Der bisherige Stand läuft unverändert weiter." >&2; exit 1; fi
  rm -f "$BUILD_STATUS"
  remote "set -e; rm -rf '$REMOTE_DIR/app.vorher'; [ ! -d '$REMOTE_DIR/app' ] || mv '$REMOTE_DIR/app' '$REMOTE_DIR/app.vorher'; mv '$REMOTE_DIR/app.new' '$REMOTE_DIR/app'; rm -rf '$REMOTE_DIR/app.vorher'"
  echo "✓ Kandidat gebaut ($(( SECONDS - T0 )) s)."
fi

schritt starten || { deploy_testsystem_nachher; exit 0; }
# Testsystem: Start nur mit geprüfter Kopie (Marke); in der Produktion ohne Wirkung
deploy_testkopie_marke_pruefen "$REMOTE_DIR"

# Sicherung vor dem Austausch, immer mit allen Teilen einer Datenbank (-wal, -shm), nie eine halbe Datei:
# - läuft der Container und gibt es merici.sqlite: Online-Sicherung im Container (merici-daten sichern, seitengenau, geprüft)
# - sonst (Container steht): Dateien samt -wal/-shm kopieren; vor der Übernahme auch die alten Einzeldateien
echo "→ Sichere die Datenbank …"
remote "set -e; cd '$REMOTE_DIR'; stempel=\$(date +%Y%m%d-%H%M%S); ziel=backup/vor-deploy-\$stempel; tmp=\$ziel.entsteht
  # eine Server-Sicherung (scripts/server/schulplattform-backup.sh) darf nicht dazwischen öffnen und schließen: als letzte
  # Verbindung legte SQLite den -wal in die Hauptdatei, mitten im Kopieren der Teile ergäbe das eine halbe Sicherung
  # Produktion: unter der Sperre der Konto-Werkzeuge (scripts/konten-produktion.sh, Stillstand und neu-anlegen), immer vor der Sperre der
  # Server-Sicherung genommen (gleiche Reihenfolge wie dort, sonst warteten beide aufeinander)
  if [ '$NAME' = merici ] && command -v flock >/dev/null 2>&1; then exec 8>/tmp/merici-umstellung.lock; flock -w 900 8 || { echo '  ✗ Ein Konto-Schritt hält /tmp/merici-umstellung.lock (Stillstand oder neu-anlegen). Nichts geändert.' >&2; exit 1; }; fi
  if command -v flock >/dev/null 2>&1 && { [ -w /run ] || [ -w /run/schulplattform-backup.lock ]; }; then exec 7>>/run/schulplattform-backup.lock; flock -w 900 7; fi
  # Reste eines abgebrochenen Laufs zuerst weg (sonst verweigert merici-daten das Ziel, und halbe Ordner zählten als Sicherung)
  rm -rf backup/*.entsteht data/.deploy-sicherung.sqlite data/.deploy-sicherung.sqlite.entsteht; mkdir -p \"\$tmp\"
  if $DOCKER container inspect -f '{{.State.Running}}' $NAME 2>/dev/null | grep -q true && [ -f data/merici.sqlite ] \\
     && $DOCKER exec $NAME test -f /repo/packages/kern/scripts/merici-daten.ts; then
    $DOCKER exec $NAME node --import tsx /repo/packages/kern/scripts/merici-daten.ts sichern --ziel /data/.deploy-sicherung.sqlite >/dev/null
    mv data/.deploy-sicherung.sqlite \"\$tmp/merici.sqlite\"
  elif [ -f data/merici.sqlite ]; then
    $DOCKER container inspect -f '{{.State.Running}}' $NAME 2>/dev/null | grep -q true && { echo '  ✗ Container läuft, aber ohne merici-daten: Sicherung nicht möglich.' >&2; exit 1; }
    for t in data/merici.sqlite data/merici.sqlite-wal data/merici.sqlite-shm; do [ ! -f \"\$t\" ] || cp -p \"\$t\" \"\$tmp/\"; done
  else
    $DOCKER container inspect -f '{{.State.Running}}' $NAME 2>/dev/null | grep -q true && $DOCKER stop -t 30 $NAME >/dev/null
    for t in data/*.sqlite data/*.sqlite-wal data/*.sqlite-shm; do [ ! -f \"\$t\" ] || cp -p \"\$t\" \"\$tmp/\"; done
  fi
  if [ -z \"\$(ls -A \"\$tmp\")\" ]; then rmdir \"\$tmp\"; echo '  (noch keine Datenbank)'
  else chmod -R go-rwx \"\$tmp\"; mv \"\$tmp\" \"\$ziel\"; echo \"  Sicherung: \$ziel (\$(du -sh \"\$ziel\" | cut -f1))\"; fi
  ls -1dt backup/vor-deploy-* 2>/dev/null | tail -n +$((KEEP_BACKUPS + 1)) | xargs -r rm -rf"

echo "→ Tausche den Container aus …"
# Projektname = Containername: so kommen sich mehrere Installationen auf einem Host (z. B. Demo und Schule) nicht in die Quere
# Produktion: Austausch unter /tmp/merici-umstellung.lock, damit kein Nacht-Deploy mitten in einen Stillstand oder ein neu-anlegen der
# Konto-Werkzeuge (scripts/konten-produktion.sh) hinein das Image tauscht; die wartet sonst nur auf das Ende und tauscht danach
remote "set -e; cd '$REMOTE_DIR/app'
  if [ '$NAME' = merici ] && command -v flock >/dev/null 2>&1; then exec 8>/tmp/merici-umstellung.lock; flock -w 900 8 || { echo '  ✗ Ein Konto-Schritt hält /tmp/merici-umstellung.lock (Stillstand oder neu-anlegen). Kein Austausch.' >&2; exit 1; }; fi
  [ ! -e '$REMOTE_DIR/STILLGELEGT' ] || { echo '  ✗ $REMOTE_DIR ist stillgelegt (scripts/deploy-merici.sh zurueck lief), kein Austausch.' >&2; exit 1; }
  $DOCKER image inspect $NAME:kandidat >/dev/null 2>&1 || { echo '  ✗ Kein Kandidat gebaut (SCHRITTE=bauen zuerst).' >&2; exit 1; }
  $DOCKER tag $NAME:kandidat $NAME:latest
  $DOCKER compose -p $NAME -f $APP/docker-compose.yml --env-file ../.env up -d --no-build --remove-orphans
  $DOCKER image prune -f --filter 'until=72h' --filter 'label!=schulplattform.keep=typst' >/dev/null || true"
if [ -n "$KI_NETZ" ]; then
  remote "if $DOCKER network inspect '$KI_NETZ' >/dev/null 2>&1; then $DOCKER network connect '$KI_NETZ' $NAME 2>/dev/null || true; echo '  Im Netz $KI_NETZ (KI-Schnittstelle).'; fi"
fi

[ "${MERICI_TROCKEN:-}" != 1 ] || { echo "[trocken] Ende (kein Warten auf den Healthcheck)."; exit 0; }
# Bereit, wenn /healthz im Container 200 meldet (alle Fächer laufen; nach einem Update darf die Schema-Phase dauern)
echo "→ Warte, bis alle Fächer laufen …"
HEALTH='fetch("http://127.0.0.1:8787/healthz").then(async r=>{const j=await r.json().catch(()=>({}));console.log(r.status,j.phase??"");process.exit(r.ok?0:1)}).catch(()=>{console.log("-");process.exit(1)})'
for _ in $(seq 1 100); do
  if stand=$(remote "$DOCKER exec $NAME node -e '$HEALTH'" 2>/dev/null); then
    # Probe je Fach im Container: /<fach>/api/config über den Verteiler (Fächer aus FAECHER_NUR_ADMIN müssen ohne Anmeldung 404 liefern)
    FAECHER="$(wert FAECHER)"; FAECHER="${FAECHER:-mathe,physik,informatik}"
    PROBE='import("/repo/apps/merici-alle/faecher.mjs").then(m=>m.nurAdminFaecher?m.nurAdminFaecher(process.env):[]).then(zu=>Promise.all(process.argv[1].split(",").map(f=>f.trim().toLowerCase()).filter(Boolean).map(f=>fetch("http://127.0.0.1:8787/"+f+"/api/config").then(r=>[f,r.status]).catch(()=>[f,0]))).then(e=>{for(const[f,s]of e)console.log("  "+f+": "+s+(zu.includes(f)?" (nur Plattform-Admins)":""));process.exit(e.every(([f,s])=>s===(zu.includes(f)?404:200))?0:1)}))'
    if ! remote "$DOCKER exec $NAME node -e '$PROBE' '$FAECHER'"; then
      echo "✗ Nicht jedes Fach antwortet. Logs:" >&2; remote "$DOCKER logs --tail 60 $NAME" >&2; exit 1
    fi
    PUBLIC="$(wert PUBLIC_URL)"; PUBLIC="${PUBLIC%/}"
    code=$(curl -s -o /dev/null -m 8 -w '%{http_code}' "$PUBLIC/${FAECHER%%,*}/api/config" || true)
    [ "$code" = 200 ] || echo "  Hinweis: $PUBLIC/${FAECHER%%,*}/api/config antwortet von hier aus mit $code (Reverse-Proxy prüfen)."
    # erst jetzt gilt der Kandidat als ausgeliefert (der Nacht-Deploy vergleicht mit .deployed-rev)
    remote "cd '$REMOTE_DIR/app' && { [ ! -f .kandidat-rev ] || cp .kandidat-rev .deployed-rev; }"
    if deploy_testlauf; then remote "touch '$REMOTE_DIR/data/.testkopie-gestartet'"; deploy_testsystem_nachher; fi
    set +e   # ab hier nur noch Ausgaben: ein Abriss darf den Erfolg nicht mehr in einen Fehler verwandeln
    echo "✓ $NAME läuft (Commit $(remote "cat '$REMOTE_DIR/app/.deployed-rev'" 2>/dev/null || echo "?"), $stand). Gesamt: $(( SECONDS - T0 )) s."
    links=$(remote "$DOCKER logs $NAME 2>&1 | grep 'einrichtung#token' | tail -n 4" || true)
    if [ -n "${GITHUB_ACTIONS:-}${CI:-}" ]; then
      # in einem CI-Protokoll weder Container-Ausgaben noch Einrichtungslinks (ein Link mit Token legt ein Admin-Konto an)
      [ -z "$links" ] || echo "  Hinweis: $(grep -c . <<<"$links") Fach/Fächer noch ohne Admin-Konto (Links: docker logs $NAME auf dem Server)."
    else
      remote "$DOCKER logs --tail 20 $NAME"
      # Einrichtungslinks (nur solange ein Fach noch kein Admin-Konto hat; nach einem Neustart gilt nur der neueste)
      [ -z "$links" ] || { echo; echo "Noch ohne Admin-Konto (Link öffnen, Anmeldename je Fach verschieden wählen):"; echo "$links"; }
    fi
    exit 0
  fi
  sleep 3
done
echo "✗ $NAME ist nicht bereit geworden (zuletzt: ${stand:-keine Antwort}). Logs:" >&2
remote "$DOCKER logs --tail 60 $NAME" >&2
exit 1
