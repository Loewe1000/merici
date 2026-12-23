#!/usr/bin/env bash
# Betrieb des Kontos in der PRODUKTION (gemeinsamer Container „merici“): die Befehle „merici-daten konten-*“ mit denselben Schutzprüfungen wie
# scripts/konten-test.sh, aber mit den Werten der Produktion und nur mit ausdrücklicher Zustimmung. Aufruf nur über scripts/deploy-merici.sh
# (Stand von main, deploy.local.env):
#
#   scripts/deploy-merici.sh konten [--trocken] [--tty] pruefen
#   scripts/deploy-merici.sh konten [--trocken] [--tty] live <befehl> [argumente …]
#   scripts/deploy-merici.sh konten [--trocken] [--tty] stillstand <befehl> [argumente …]
#
#   scripts/deploy-merici.sh neu-anlegen [--trocken]
#
#   pruefen      nur die Schutzprüfungen gegen den Server, ändert nichts
#   neu-anlegen  Rückfall in Minuten nach einer Änderung der .env (z. B. KONTO_SITZUNG=aus): die .env wie beim Start prüfen (in einem eigenen
#                Gefäß mit demselben Image; bräche der Start ab, endet es ohne Änderung), sichern, docker compose … up -d --no-build mit dem
#                vorhandenen Image, KI-Netz (ANGELEKTRON_KI_NETZ) wieder verbinden, Probe bis /healthz und jedes Fach antworten
#   live         Befehl im LAUFENDEN Container (docker exec): konten-trennen, -zusammenfuehren, -sperren, -entsperren, -bereinigen, -auskunft,
#                -loeschen, -protokoll, -abmeldungen-anwenden, -inventar, -pruefen, -export, checkpoint, sichern, dazu die Trockenläufe von -import
#                (mit --trocken), -zurueck, -wiederanwenden und -verknuepfen (ohne --ausfuehren). Echtläufe von -import, -zurueck, -wiederanwenden und
#                -verknuepfen nur im Stillstand.
#   stillstand   Stillstand ALLER Fächer: Container anhalten, im zweiten Gefäß (dasselbe Image, derselbe Datenordner, ohne Netz, Nutzer des
#                Datenordners) zuerst „sichern“ und dann den Befehl ausführen, den Container in jedem Fall wieder starten (auch nach einem Fehler),
#                Probe bis /healthz und jedes Fach antworten: konten-verknuepfen, -zurueck, -export, -import, -wiederanwenden, -rueckweg-aufheben,
#                -abmeldungen-anwenden, -bereinigen, sichern, checkpoint
#
# Schutzprüfungen (vor jedem Schreibzugriff, alles gegen den Server):
# - <REMOTE_DIR>/UMGESTELLT liegt da, STILLGELEGT nicht; der Container „merici“ läuft, sein /data-Mount ist <REMOTE_DIR>/data.
# - Die Argumente dürfen nur Buchstaben, Ziffern und _ . : = , / + @ - enthalten (kein Shell-Zeichen läuft über ssh); nur Befehle der Liste.
# - konten-zurueck --ausfuehren: Abbruch, wenn der Container oder <REMOTE_DIR>/.env KONTO_SCHICHT an hat oder einer der beiden Orte nicht lesbar ist
#   (scripts/konten-schicht.sh). Das Werkzeug setzt danach selbst die Sperre gegen ein leeres Neuanlegen (konto/schema.ts, RUECKWEG_MARKE).
# - Zustimmung: außer bei pruefen und im Trockenlauf das Wort „merici“ eintippen (vom Terminal, nicht aus der Standardeingabe: die gehört der
#   Passphrase von --passphrase-stdin). Ohne Terminal nur mit MERICI_KONTEN_ZUSTIMMUNG=merici.
# - Stillstand unter den Sperren /tmp/merici-umstellung.lock und /tmp/schulplattform-build.lock (kein Deploy und kein Bau gleichzeitig). Den
#   Nacht-Deploy vorher ausschalten (Repository-Variable NACHT_DEPLOY_MERICI), siehe apps/merici-alle/README.md.
# - Stillstand auch unter der Sperre der Server-Sicherung /run/schulplattform-backup.lock (wie deploy-merici.sh Schritt 5); fehlt flock, warnt er.
# - Der Ablauf im Stillstand ignoriert HUP und PIPE (abgerissene Verbindung, auch mit --tty) und wartet auf das Gefäß (docker wait), bevor er
#   „merici“ wieder startet. Jeder Schritt steht mit Zeit in <REMOTE_DIR>/konten-stillstand.log (Ausgang des Befehls, Start, Probe).
# - Die Image-ID von „merici“ ist am Ende gleich wie vorher (sonst Alarm, Ausgang 3).
# --tty: interaktiv (Passphrase von konten-export, -import und -zurueck wird eingegeben, nie als Argument übergeben)
# --trocken: druckt jeden ssh-Aufruf und führt keinen aus.
#
# Erwartet von scripts/deploy-merici.sh: HOST, NEU (REMOTE_DIR), NAME (merici), DOCKER und MERICI_KONTEN_AUS_DEPLOY=1; KI_NETZ optional.
set -euo pipefail

[ "${MERICI_KONTEN_AUS_DEPLOY:-}" = 1 ] || { echo "✗ Nur über scripts/deploy-merici.sh konten … aufrufen (Stand von main, deploy.local.env)." >&2; exit 2; }
: "${HOST:?}" "${NEU:?}" "${NAME:?}" "${DOCKER:?}"
cd "$(dirname "$0")/.."

USAGE="Aufruf: scripts/deploy-merici.sh konten [--trocken] [--tty] <pruefen|live|stillstand> [befehl [argumente …]] oder scripts/deploy-merici.sh neu-anlegen [--trocken]"
TROCKEN=0; TTY=0; MODUS=""; BEFEHL=()
while [ $# -gt 0 ]; do
  case "$1" in
    --trocken) TROCKEN=1 ;;
    --tty) TTY=1 ;;
    pruefen|live|stillstand|neu-anlegen) MODUS="$1"; shift; BEFEHL=("$@"); break ;;
    *) echo "$USAGE" >&2; exit 2 ;;
  esac
  shift
done
[ -n "$MODUS" ] || { echo "$USAGE" >&2; exit 2; }
[ "$NAME" = merici ] || { echo "✗ Dieses Skript arbeitet nur am Produktionscontainer „merici“ (Testsystem: scripts/konten-test.sh)." >&2; exit 2; }
case "$NEU" in /*) ;; *) echo "✗ MERICI_GESAMT_REMOTE_DIR muss ein absoluter Pfad sein." >&2; exit 2 ;; esac
[[ "$NEU" =~ ^/[A-Za-z0-9_./-]+$ && "$NEU" != *..* ]] || { echo "✗ MERICI_GESAMT_REMOTE_DIR „${NEU}“ enthält nicht erlaubte Zeichen." >&2; exit 2; }

ERLAUBT_LIVE=" konten-trennen konten-zusammenfuehren konten-sperren konten-entsperren konten-bereinigen konten-auskunft konten-loeschen konten-protokoll konten-abmeldungen-anwenden konten-inventar konten-pruefen konten-export konten-import konten-zurueck konten-wiederanwenden konten-verknuepfen checkpoint sichern "
ERLAUBT_STILLSTAND=" konten-verknuepfen konten-zurueck konten-export konten-import konten-wiederanwenden konten-rueckweg-aufheben konten-abmeldungen-anwenden konten-bereinigen sichern checkpoint "
ARGS_TEXT=""
if [ "$MODUS" = neu-anlegen ]; then
  [ ${#BEFEHL[@]} -eq 0 ] || { echo "✗ neu-anlegen nimmt keine Argumente. $USAGE" >&2; exit 2; }
elif [ "$MODUS" != pruefen ]; then
  [ ${#BEFEHL[@]} -ge 1 ] || { echo "✗ Es fehlt der Befehl. $USAGE" >&2; exit 2; }
  liste="$ERLAUBT_LIVE"; [ "$MODUS" = stillstand ] && liste="$ERLAUBT_STILLSTAND"
  case "$liste" in *" ${BEFEHL[0]} "*) ;; *) echo "✗ „${BEFEHL[0]}“ ist im Modus $MODUS nicht erlaubt (erlaubt:$liste)." >&2; exit 2 ;; esac
  for a in "${BEFEHL[@]}"; do
    [[ "$a" =~ ^[A-Za-z0-9_.:=,/+@-]+$ ]] || { echo "✗ Argument „${a}“ enthält ein nicht erlaubtes Zeichen." >&2; exit 2; }
    case "$a" in --ordner|--ordner=*) echo "✗ --ordner setzt das Skript selbst (/data)." >&2; exit 2 ;; esac
    ARGS_TEXT="$ARGS_TEXT $a"
  done
  if [ "$MODUS" = live ]; then
    case "${BEFEHL[0]}" in
      konten-import) case "$ARGS_TEXT" in *" --trocken"*) ;; *) echo "✗ konten-import im Modus live nur mit --trocken (der Echtlauf braucht den Stillstand)." >&2; exit 2 ;; esac ;;
      konten-zurueck|konten-wiederanwenden|konten-verknuepfen) case "$ARGS_TEXT" in *" --ausfuehren"*) echo "✗ ${BEFEHL[0]} --ausfuehren braucht den Stillstand (Modus stillstand)." >&2; exit 2 ;; esac ;;
    esac
  fi
fi
FLAG_I=""
case "$ARGS_TEXT" in *" --passphrase-stdin"*) FLAG_I="-i" ;; esac
ZURUECK_ECHT=0
if [ "${BEFEHL[0]:-}" = konten-zurueck ]; then case "$ARGS_TEXT" in *" --ausfuehren"*) ZURUECK_ECHT=1 ;; esac; fi

remote() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; return 0; fi
  ssh -n -o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=8 "$HOST" "$@"
}
# Wie remote, aber die Standardeingabe geht durch (die Passphrase von --passphrase-stdin): nur für den letzten Aufruf
remote_ein() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=8 "$HOST" "$@"
}

ZUSATZ=""; [ "$TROCKEN" = 0 ] || ZUSATZ=" (Trockenlauf)"
echo "→ Konten in der PRODUKTION ($NAME auf $HOST, Ordner $NEU)$ZUSATZ"
remote "$DOCKER version --format '{{.Server.Version}}'" >/dev/null || { echo "✗ Docker auf $HOST nicht erreichbar." >&2; exit 1; }

# --- Schutzprüfungen (gegen den Server) ---
remote "test -f '$NEU/UMGESTELLT' && test ! -e '$NEU/STILLGELEGT'" || {
  echo "✗ $NEU ist nicht der laufende gemeinsame Container (UMGESTELLT fehlt oder STILLGELEGT liegt da). Es wird nichts geändert." >&2; exit 1; }
if [ "$TROCKEN" = 0 ]; then
  laeuft="$(remote "$DOCKER inspect $NAME --format '{{.State.Running}}' 2>/dev/null || echo fehlt" | tr -d '\r\n ')"
  [ "$laeuft" = true ] || { echo "✗ Der Container $NAME läuft nicht ($laeuft). Erst in Ordnung bringen, dann die Konten. Es wird nichts geändert." >&2; exit 1; }
  ist="$(remote "p=\$($DOCKER inspect $NAME --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}' 2>/dev/null || true)
    if [ -n \"\$p\" ] && [ \"\$(readlink -f \"\$p\")\" = \"\$(readlink -f '$NEU/data')\" ]; then echo GLEICH; fi" | tr -d '\r\n ')"
  [ "$ist" = GLEICH ] || { echo "✗ Der /data-Mount von $NAME ist nicht $NEU/data. Es wird nichts geändert." >&2; exit 1; }
else
  echo "  (Trockenlauf: Zustand und Mount von $NAME werden nur im echten Lauf geprüft)"
fi
IMAGE_VORHER="$(remote "$DOCKER inspect $NAME --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
echo "✓ Schutzprüfungen in Ordnung."

fertig() {
  [ "$TROCKEN" = 1 ] && return 0
  local nachher
  nachher="$(remote "$DOCKER inspect $NAME --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
  if [ "$nachher" != "${IMAGE_VORHER:-}" ]; then
    echo "✗ ALARM: Das Image von „${NAME}“ hat sich während des Laufs geändert (vorher ${IMAGE_VORHER:-keins}, nachher ${nachher:-keins}). Lief ein Deploy? Sofort prüfen." >&2
    exit 3
  fi
  echo "  Image von „${NAME}“ unverändert."
}
[ "$MODUS" != pruefen ] || { fertig; exit 0; }

# konten-zurueck --ausfuehren: nie bei eingeschalteter Schicht (Container und .env; der Server liefert nur die Zeilen KONTO_SCHICHT=…)
. scripts/konten-schicht.sh
if [ "$ZURUECK_ECHT" = 1 ] && [ "$TROCKEN" = 0 ]; then
  zeilen_container="$(remote "e=\$($DOCKER inspect $NAME --format '{{range .Config.Env}}{{println .}}{{end}}' 2>/dev/null) || exit 1; printf '%s\n' \"\$e\" | grep -E '^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*=' || true")" || {
    echo "✗ Die Umgebung von $NAME ist nicht lesbar: die Schicht lässt sich nicht prüfen. Es wird nichts geändert." >&2; exit 1; }
  zeilen_env="$(remote "grep -E '^[[:space:]]*(export[[:space:]]+)?KONTO_SCHICHT[[:space:]]*=' '$NEU/.env' || true")" || {
    echo "✗ $NEU/.env ist nicht lesbar: die Schicht lässt sich nicht prüfen. Es wird nichts geändert." >&2; exit 1; }
  if konto_schicht_an "$(printf '%s\n' "$zeilen_container" | konto_schicht_wert)" || konto_schicht_an "$(printf '%s\n' "$zeilen_env" | konto_schicht_wert)"; then
    echo "✗ KONTO_SCHICHT ist in $NAME oder $NEU/.env noch „an“. Erst KONTO_SCHICHT=aus in die .env, den Container neu anlegen (docker compose … up -d --no-build), dann den Rückweg. Es wird nichts geändert." >&2
    exit 1
  fi
fi

# --- Zustimmung ---
if [ "$TROCKEN" = 0 ]; then
  if [ "$MODUS" = neu-anlegen ]; then
    echo "⚠ $NAME wird mit der aktuellen $NEU/.env neu angelegt (gleiches Image, kein Bau). Alle Fächer sind dabei kurz nicht erreichbar."
  elif [ "$MODUS" = stillstand ]; then
    echo "⚠ STILLSTAND der Produktion: Alle Fächer sind nicht erreichbar, bis Sicherung und Befehl fertig sind und $NAME wieder antwortet."
  else
    echo "⚠ Befehl im laufenden Produktionscontainer."
  fi
  echo "  Befehl:${ARGS_TEXT}"
  antwort="${MERICI_KONTEN_ZUSTIMMUNG:-}"
  if [ -z "$antwort" ]; then
    if { : </dev/tty; } 2>/dev/null; then
      printf "  Zum Bestätigen „merici“ eintippen: " >/dev/tty
      IFS= read -r antwort </dev/tty || antwort=""
    fi
  fi
  [ "$antwort" = merici ] || { echo "✗ Keine Zustimmung. Es wird nichts geändert." >&2; exit 1; }
fi

TOOL="node --import tsx /repo/packages/kern/scripts/merici-daten.ts"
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

# --- Stillstand: Sperren, anhalten, sichern, Befehl, in jedem Fall wieder starten, Probe ---
HEALTH='fetch("http://127.0.0.1:8787/healthz").then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))'
PROBE='import("/repo/apps/merici-alle/faecher.mjs").then(m=>m.nurAdminFaecher?m.nurAdminFaecher(process.env):[]).then(zu=>Promise.all(process.argv[1].split(",").map(f=>f.trim().toLowerCase()).filter(Boolean).map(f=>fetch("http://127.0.0.1:8787/"+f+"/api/config").then(r=>[f,r.status]).catch(()=>[f,0]))).then(e=>{for(const[f,s]of e)console.log("  "+f+": "+s+(zu.includes(f)?" (nur Plattform-Admins)":""));process.exit(e.every(([f,s])=>s===(zu.includes(f)?404:200))?0:1)}))'
PROTOKOLL="$NEU/konten-stillstand.log"
# Prüfung der .env wie beim Start des Verteilers (faecher.mjs: FAECHER, kontoSchalterFehler, kontoCodeGeheimnisLage; dazu kein
# TESTSYSTEM_HINWEIS, denn dieses Skript arbeitet nur an der Produktion), im vorhandenen Image mit
# derselben env_file wie „up“. Gibt nur Namen und Gründe aus, nie einen Wert. Ausgang 1: der Start bräche ab, 2: Prüfung nicht möglich.
STARTPRUEF='import("/repo/apps/merici-alle/faecher.mjs").then(m=>{const e=process.env;const fa=(e.FAECHER??"mathe,physik,informatik").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);const meldungen=[];if(!fa.length)meldungen.push("FAECHER ist leer.");const unbekannt=fa.filter(f=>!(m.ALLE&&m.ALLE[f]));if(unbekannt.length)meldungen.push("Unbekanntes Fach in FAECHER: "+unbekannt.join(", ")+".");if(typeof m.nurAdminFaecher=="function"){try{const zu=m.nurAdminFaecher(e);if(fa.length&&fa.every(f=>zu.includes(f)))meldungen.push("Jedes Fach in FAECHER steht in FAECHER_NUR_ADMIN.")}catch(x){meldungen.push(x.message)}}const sf=typeof m.kontoSchalterFehler=="function"?m.kontoSchalterFehler(e):[];if(sf.length)meldungen.push(sf.join(", ")+" nicht erlaubt: Die Konto-Schalter gelten für alle Fächer gleich und haben kein Fach-Präfix.");const g=typeof m.kontoCodeGeheimnisLage=="function"?m.kontoCodeGeheimnisLage(e):{};if(g.fehler)meldungen.push(g.fehler);if(String(e.TESTSYSTEM_HINWEIS??"").trim())meldungen.push("TESTSYSTEM_HINWEIS ist gesetzt: Das öffnet in der Produktion die Messseite /spike-0b und das Callback-Präfix spike. Zeile entfernen.");for(const z of meldungen)console.error("  "+z);process.exit(meldungen.length?1:0)}).catch(x=>{console.error("  Prüfung nicht möglich: "+(x&&x.message));process.exit(2)})'

# --- Neu anlegen (Rückfall in Minuten nach einer Änderung der .env, z. B. KONTO_SITZUNG=aus): erst sichern, dann docker compose … up -d
#     --no-build mit dem vorhandenen Image, KI-Netz wieder verbinden, Probe bis /healthz und jedes Fach antworten. Ohne Bau, ohne Code-Upload.
if [ "$MODUS" = neu-anlegen ]; then
  echo "→ $NAME wird neu angelegt (Schalter aus $NEU/.env)"
  ABLAUF="set +e; cd '$NEU'
  trap '' HUP PIPE
  trap 'echo \"  (Abbruch nicht möglich: der Ablauf bringt $NAME in jedem Fall wieder hoch)\" >&2' INT TERM QUIT
  prot() { echo \"\$(date '+%F %T') neu-anlegen: \$*\" >>'$PROTOKOLL' 2>/dev/null; }
  prot Beginn
  if command -v flock >/dev/null 2>&1; then
    exec 8>/tmp/merici-umstellung.lock; flock -w 600 8 || { echo '✗ Ein anderer Schritt hält /tmp/merici-umstellung.lock.' >&2; prot 'Ende: Sperre umstellung belegt'; exit 1; }
    exec 9>/tmp/schulplattform-build.lock; flock -w 600 9 || { echo '✗ Gerade baut ein Deploy (/tmp/schulplattform-build.lock).' >&2; prot 'Ende: Sperre build belegt'; exit 1; }
  else
    echo '⚠ flock fehlt auf dem Server: neu anlegen OHNE Sperren (nicht während eines Deploys starten).' >&2
  fi
  [ -f app/apps/merici-alle/docker-compose.yml ] || { echo '✗ $NEU/app/apps/merici-alle/docker-compose.yml fehlt. Nichts geändert.' >&2; prot 'Ende: compose-Datei fehlt'; exit 1; }
  faecher=\$(grep -E '^FAECHER=' .env | tail -n 1 | cut -d= -f2- | tr -d '\"' ); faecher=\${faecher:-mathe,physik,informatik}
  # Erst die .env wie beim Start prüfen (eigenes Gefäß, der laufende Container bleibt): bräche der Verteiler ab, liefe der neue Container in einer
  # Neustart-Schleife und alle Fächer wären weg, bis jemand die .env berichtigt
  ( cd app && $DOCKER compose -p $NAME -f apps/merici-alle/docker-compose.yml --env-file ../.env run --rm --no-deps -T merici node -e '$STARTPRUEF' </dev/null )
  prc=\$?
  if [ \$prc != 0 ]; then
    if [ \$prc = 1 ]; then echo '✗ Mit dieser .env bräche der Start ab (siehe oben). Erst $NEU/.env berichtigen. $NAME läuft unverändert weiter, nichts geändert.' >&2
    else echo '✗ Die .env ließ sich nicht wie beim Start prüfen (Ausgang '\$prc'). $NAME läuft unverändert weiter, nichts geändert.' >&2; fi
    prot \"Ende: Prüfung der .env Ausgang \$prc, nichts geändert\"
    exit 1
  fi
  prot '.env geprüft'
  $DOCKER exec $NAME $TOOL sichern --ordner /data </dev/null || { echo '✗ Die Sicherung vorher ist gescheitert. Nichts geändert.' >&2; prot 'Ende: Sicherung gescheitert'; exit 1; }
  prot gesichert
  ( cd app && $DOCKER compose -p $NAME -f apps/merici-alle/docker-compose.yml --env-file ../.env up -d --no-build )
  rc=\$?
  if [ \$rc != 0 ]; then
    echo '✗ docker compose … up ist gescheitert (Ausgang '\$rc'). Der Container wird wieder gestartet, falls es ihn noch gibt.' >&2
    prot \"compose Ausgang \$rc\"
    $DOCKER start $NAME >/dev/null 2>&1
  else
    prot neu-angelegt
  fi
  ${KI_NETZ:+if $DOCKER network inspect '$KI_NETZ' >/dev/null 2>&1; then $DOCKER network connect '$KI_NETZ' $NAME 2>/dev/null || true; fi}
  ok=0
  for i in \$(seq 1 90); do
    if $DOCKER exec $NAME node -e '$HEALTH' >/dev/null 2>&1; then ok=1; break; fi
    sleep 2
  done
  [ \$ok = 1 ] || { echo '✗ $NAME antwortet nach dem Neuanlegen nicht auf /healthz (3 Minuten). Logs: docker logs --tail 60 $NAME' >&2; prot 'FEHLER: /healthz antwortet nicht'; exit 1; }
  $DOCKER exec $NAME node -e '$PROBE' \"\$faecher\" || { echo '✗ Nicht jedes Fach antwortet.' >&2; prot 'FEHLER: nicht jedes Fach antwortet'; exit 1; }
  echo '  $NAME läuft mit der aktuellen .env, alle Fächer antworten.'
  prot \"Ende: alle Fächer antworten, Ausgang \$rc\"
  exit \$rc"
  rc=0
  remote "$ABLAUF" || rc=$?
  if [ "$rc" = 255 ] && [ "$TROCKEN" = 0 ]; then
    echo "✗ Die Verbindung ist abgerissen. Der Ablauf auf dem Server läuft weiter. Stand: ssh $HOST tail -n 20 $PROTOKOLL" >&2
  fi
  fertig
  exit "$rc"
fi

echo "→ $NAME wird angehalten (Stillstand aller Fächer), Befehl:${ARGS_TEXT}"
ABLAUF="set +e; cd '$NEU'
  trap '' HUP PIPE
  trap 'echo \"  (Abbruch nicht möglich: der Ablauf startet $NAME in jedem Fall wieder)\" >&2' INT TERM QUIT
  prot() { echo \"\$(date '+%F %T') \$*\" >>'$PROTOKOLL' 2>/dev/null; }
  prot \"Beginn:${ARGS_TEXT}\"
  if command -v flock >/dev/null 2>&1; then
    exec 8>/tmp/merici-umstellung.lock; flock -w 600 8 || { echo '✗ Ein anderer Schritt hält /tmp/merici-umstellung.lock.' >&2; prot 'Ende: Sperre umstellung belegt, nichts angehalten'; exit 1; }
    exec 9>/tmp/schulplattform-build.lock; flock -w 600 9 || { echo '✗ Gerade baut ein Deploy (/tmp/schulplattform-build.lock).' >&2; prot 'Ende: Sperre build belegt, nichts angehalten'; exit 1; }
    if [ -w /run ] || [ -w /run/schulplattform-backup.lock ]; then
      exec 7>>/run/schulplattform-backup.lock; flock -w 900 7 || { echo '✗ Die Server-Sicherung läuft noch (/run/schulplattform-backup.lock).' >&2; prot 'Ende: Sperre backup belegt, nichts angehalten'; exit 1; }
    else
      echo '⚠ /run/schulplattform-backup.lock ist nicht beschreibbar: der Stillstand läuft ohne die Sperre der Server-Sicherung.' >&2
    fi
  else
    echo '⚠ flock fehlt auf dem Server: der Stillstand läuft OHNE Sperren (Deploy, Bau, Server-Sicherung). Nicht während eines Deploys oder der nächtlichen Sicherung starten.' >&2
  fi
  IMG=\$($DOCKER inspect $NAME --format '{{.Image}}' 2>/dev/null)
  [ -n \"\$IMG\" ] || { echo '✗ Container $NAME nicht gefunden.' >&2; exit 1; }
  uid=\$(stat -c %u data); gid=\$(stat -c %g data)
  src=\$($DOCKER inspect $NAME --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}' 2>/dev/null)
  [ -n \"\$src\" ] && [ \"\$(readlink -f \"\$src\")\" = \"\$(readlink -f \"\$PWD/data\")\" ] || { echo '✗ Der /data-Mount von $NAME ist nicht $NEU/data: es wird nichts angehalten.' >&2; exit 1; }
  faecher=\$(grep -E '^FAECHER=' .env | tail -n 1 | cut -d= -f2- | tr -d '\"' ); faecher=\${faecher:-mathe,physik,informatik}
  $DOCKER stop -t 60 $NAME >/dev/null 2>&1
  # Blieb der Container am Laufen, darf kein zweites Gefäß auf dieselbe /data: Ende ohne Befehl (der Container läuft ja noch)
  if [ \"\$($DOCKER inspect $NAME --format '{{.State.Running}}' 2>/dev/null)\" != false ]; then
    echo '✗ $NAME ließ sich nicht anhalten: der Befehl läuft nicht. Zustand prüfen: docker ps -a --filter name=$NAME' >&2; prot 'Ende: Anhalten gescheitert, kein Befehl'; exit 1
  fi
  prot 'angehalten'
  GEF=merici-konten-\$\$
  rc=0
  $DOCKER run --rm --network none --name \"\$GEF-sichern\" -u \$uid:\$gid -v \"\$PWD/data:/data\" -e DATA_DIR=/data \"\$IMG\" $TOOL sichern --ordner /data </dev/null || { rc=\$?; echo '✗ Die Sicherung vor dem Befehl ist gescheitert: der Befehl läuft nicht.' >&2; }
  $DOCKER wait \"\$GEF-sichern\" >/dev/null 2>&1
  prot \"Sicherung Ausgang \$rc\"
  if [ \$rc = 0 ]; then
    $DOCKER run --rm ${RUN_FLAGS:+$RUN_FLAGS }--network none --name \"\$GEF\" -u \$uid:\$gid -v \"\$PWD/data:/data\" -e DATA_DIR=/data \"\$IMG\" $TOOL${ARGS_TEXT} --ordner /data
    rc=\$?
    # Riss die Verbindung ab, kann der docker-Client vor dem Gefäß enden: erst starten, wenn das Gefäß nicht mehr in /data schreibt
    $DOCKER wait \"\$GEF\" >/dev/null 2>&1
    prot \"Befehl Ausgang \$rc\"
  fi
  $DOCKER start $NAME >/dev/null 2>&1 || { echo '✗ $NAME ließ sich nicht wieder starten. Sofort von Hand: docker start $NAME' >&2; prot 'FEHLER: Start gescheitert'; exit 1; }
  prot 'gestartet'
  ok=0
  for i in \$(seq 1 90); do
    if $DOCKER exec $NAME node -e '$HEALTH' >/dev/null 2>&1; then ok=1; break; fi
    sleep 2
  done
  [ \$ok = 1 ] || { echo '✗ $NAME antwortet nach dem Start nicht auf /healthz (3 Minuten). Logs: docker logs --tail 60 $NAME' >&2; prot 'FEHLER: /healthz antwortet nicht'; exit 1; }
  $DOCKER exec $NAME node -e '$PROBE' \"\$faecher\" || { echo '✗ Nicht jedes Fach antwortet.' >&2; prot 'FEHLER: nicht jedes Fach antwortet'; exit 1; }
  echo '  $NAME läuft wieder, alle Fächer antworten.'
  prot \"Ende: alle Fächer antworten, Ausgang \$rc\"
  exit \$rc"
rc=0
if [ "$TTY" = 1 ] && [ "$TROCKEN" = 0 ]; then
  ssh -o BatchMode=yes -t "$HOST" "$ABLAUF" || rc=$?
else
  remote_ein "$ABLAUF" || rc=$?
fi
if [ "$rc" = 255 ] && [ "$TROCKEN" = 0 ]; then
  # ssh selbst ist gescheitert (Verbindung weg): der Ablauf auf dem Server läuft weiter (HUP und PIPE ignoriert) und startet $NAME wieder
  echo "✗ Die Verbindung ist abgerissen. Der Ablauf auf dem Server läuft weiter und startet $NAME in jedem Fall wieder." >&2
  echo "  Stand und Ausgang abholen: ssh $HOST tail -n 20 $PROTOKOLL   (letzte Zeile „Ende: …“), danach scripts/deploy-merici.sh konten pruefen" >&2
fi
fertig
exit "$rc"
