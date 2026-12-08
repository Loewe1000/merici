#!/bin/bash
#
# Sicherung der Schulplattform auf dem Schulserver: die Einzel-Datenbanken der Fächer (Mathe, Physik, Informatik) und,
# sobald es sie gibt, die gemeinsame merici.sqlite des Containers „merici“ (scripts/deploy-merici.sh umstellen).
# Nach der Umstellung liegt in den alten Fach-Ordnern STILLGELEGT; deren Dateien bleiben dann weg, ihre Daten stecken in
# merici.sqlite. Solange merici.sqlite fehlt (sie entsteht unter anderem Namen und heißt erst fertig so), bleiben die alten
# Dateien in der Sicherung, auch wenn sie schon stillgelegt sind. So gibt es während der Umstellung keine Lücke.
# Liegt auf dem Server unter /srv/schulplattform-backup.sh, läuft als root per /etc/cron.d/schulplattform-backup.
# Anleitung zum Zurückspielen: docs/SICHERUNG.md
#
#   schulplattform-backup.sh              nächtlich: Kopien der Datenbanken und ihrer .env-Dateien,
#                                         verschlüsselt (gpg, AES256) per WebDAV ins IServ; Aufbewahrung dort
#                                         KEEP_DAYS Tagesstände plus je ein Anker nahe ANCHOR_DAYS
#   schulplattform-backup.sh --lokal      stündlich: gepackte Kopien der Datenbanken nur auf dem Server (KEEP_HOURS Stunden)
#   schulplattform-backup.sh --probelauf  nur anzeigen, was die Aufbewahrung löschen würde
#
# Jede Kopie entsteht im laufenden Betrieb mit sqlite3 .backup (stimmig, auch mit WAL) und wird mit
# PRAGMA integrity_check geprüft. Fehler gehen per Mail an MAILTO. Lokal wird erst aufgeräumt, wenn der
# Upload nachweislich vollständig ist.
#
# Einstellungen (optional) in /srv/schulplattform-backup.env, z. B. MAILTO=…; die WebDAV-Zugangsdaten sind die des
# Mailversands (SMTP_USER/SMTP_PASS aus der .env von Mathe, ohne die aus der gemeinsamen .env, dort auch als MATHE__SMTP_…).
# Passphrase: /srv/schulplattform-backup.key (nur root).

set -u
umask 077

CONF=/srv/schulplattform-backup.env
[ -f "$CONF" ] && . "$CONF"

APPS="${APPS:-mericimathe angelektron nutrotto}"
BASE="${BASE:-/srv/docker}"
LOCAL_DIR="${LOCAL_DIR:-/srv/backups/schulplattform}"
KEY_FILE="${KEY_FILE:-/srv/schulplattform-backup.key}"
MERICI="${MERICI:-merici}"   # Ordner des gemeinsamen Containers unter $BASE (Datei data/merici.sqlite)
CRED_ENV="${CRED_ENV:-$BASE/mericimathe/.env}"
[ -f "$CRED_ENV" ] || [ ! -f "$BASE/$MERICI/.env" ] || CRED_ENV="$BASE/$MERICI/.env"
WEBDAV_URL="${WEBDAV_URL:-}"   # Zielordner im WebDAV mit / am Ende, z. B. https://webdav.example.org/Files/Backups/Schulplattform/
KEEP_DAYS="${KEEP_DAYS:-14}"
ANCHOR_DAYS="${ANCHOR_DAYS:-30 90 365}"
KEEP_HOURS="${KEEP_HOURS:-48}"
MAILTO="${MAILTO:-}"

MODE=nacht
case "${1:-}" in
  --lokal) MODE=lokal ;;
  --probelauf) MODE=probe ;;
  "") ;;
  *) echo "Unbekannte Option: $1" >&2; exit 2 ;;
esac

log() { echo "$(date '+%F %T') $*"; }

fail() {
  log "❌ $1"
  if [ -n "$MAILTO" ] && command -v mail >/dev/null; then
    printf '%s\n\nProtokoll: /var/log/schulplattform-backup.log\n' "$1" | mail -s "Schulplattform-Sicherung fehlgeschlagen" "$MAILTO"
  fi
  [ -n "${WORK:-}" ] && rm -rf "$WORK"
  exit 1
}

[ "$MODE" = lokal ] || [ -n "$WEBDAV_URL" ] || fail "WEBDAV_URL fehlt (in $CONF setzen)."

# nie zwei Läufe gleichzeitig (stündlich und nächtlich)
exec 9>/run/schulplattform-backup.lock
flock -w 900 9 || fail "Ein anderer Sicherungslauf hängt seit über 15 Minuten."

# Wert aus einer .env lesen (die Dateien sind nicht als Shell-Skript lesbar)
envval() { grep "^$2=" "$1" | head -1 | cut -d= -f2- | sed -E "s/^\"(.*)\"$/\1/; s/^'(.*)'$/\1/"; }

# Was gesichert wird (Namen der Ordner unter $BASE): merici, sobald data/merici.sqlite fertig ist, dazu jedes alte Fach,
# das nicht stillgelegt ist oder dessen Daten noch nicht in merici.sqlite angekommen sind
quellen() {
  local app gesamt=""
  [ -f "$BASE/$MERICI/data/merici.sqlite" ] && { gesamt=1; echo "$MERICI"; }
  for app in $APPS; do
    # nach der Umstellung: stillgelegt, oder Ordner/Datei schon aufgeräumt
    [ -n "$gesamt" ] && { [ -f "$BASE/$app/STILLGELEGT" ] || [ ! -e "$(datei "$app")" ]; } && continue
    echo "$app"
  done
}
datei() { if [ "$1" = "$MERICI" ]; then echo "$BASE/$1/data/merici.sqlite"; else echo "$BASE/$1/data/$1.sqlite"; fi; }
QUELLEN=$(quellen)

# Stimmige, geprüfte Kopien aller Datenbanken nach $1
snapshot() {
  local dir="$1" app src dst res
  for app in $QUELLEN; do
    src=$(datei "$app")
    dst="$dir/$(basename "$src")"
    [ -f "$src" ] || fail "Datenbank fehlt: $src"
    sqlite3 "$src" ".timeout 20000" ".backup '$dst'" 2>"$dir/err" || fail "Kopie von $app fehlgeschlagen: $(tail -2 "$dir/err")"
    res=$(sqlite3 "$dst" "PRAGMA integrity_check;" 2>&1 | head -3)
    [ "$res" = "ok" ] || fail "Kopie von $app ist beschädigt: $res"
  done
  rm -f "$dir/err"
}

mkdir -p "$LOCAL_DIR/stuendlich" "$LOCAL_DIR/naechtlich"
chmod 700 "$LOCAL_DIR"

# ------------------------------------------------------------------ stündlich, nur lokal
if [ "$MODE" = lokal ]; then
  WORK=$(mktemp -d "$LOCAL_DIR/.arbeit-XXXXXX")
  snapshot "$WORK"
  out="$LOCAL_DIR/stuendlich/schulplattform-$(date +%F-%H%M).tar.gz"
  tar -czf "$out" -C "$WORK" . || fail "tar fehlgeschlagen ($out)"
  rm -rf "$WORK"
  find "$LOCAL_DIR/stuendlich" -name 'schulplattform-*.tar.gz' -mmin +$((KEEP_HOURS * 60)) -delete
  log "✅ stündlich: $(basename "$out") ($(du -h "$out" | cut -f1); $(echo $QUELLEN)), behalten: $(ls "$LOCAL_DIR/stuendlich" | wc -l)"
  exit 0
fi

# ------------------------------------------------------------------ nächtlich, verschlüsselt ins IServ
DAV_USER=$(envval "$CRED_ENV" SMTP_USER); [ -n "$DAV_USER" ] || DAV_USER=$(envval "$CRED_ENV" MATHE__SMTP_USER)
DAV_PASS=$(envval "$CRED_ENV" SMTP_PASS); [ -n "$DAV_PASS" ] || DAV_PASS=$(envval "$CRED_ENV" MATHE__SMTP_PASS)
[ -n "$DAV_USER" ] && [ -n "$DAV_PASS" ] || fail "WebDAV-Zugangsdaten (SMTP_USER/SMTP_PASS) fehlen in $CRED_ENV"
[ -s "$KEY_FILE" ] || fail "Passphrase fehlt: $KEY_FILE"
CURL_AUTH=$(mktemp)
trap 'rm -f "$CURL_AUTH"' EXIT
esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
printf 'user = "%s:%s"\n' "$(esc "$DAV_USER")" "$(esc "$DAV_PASS")" >"$CURL_AUTH"   # Zugangsdaten nicht in der Prozessliste
dav() { curl -s -K "$CURL_AUTH" "$@"; }

age_of() {
  local d
  d=$(basename "$1" | sed -n 's/^schulplattform-\([0-9]\{4\}-[0-9]\{2\}-[0-9]\{2\}\)\.tar\.gz\.gpg$/\1/p')
  [ -z "$d" ] && return 1
  echo $(( ( $(date +%s) - $(date -d "$d" +%s) ) / 86400 ))
}

if [ "$MODE" = nacht ]; then
  NAME="schulplattform-$(date +%F).tar.gz.gpg"
  WORK=$(mktemp -d "$LOCAL_DIR/.arbeit-XXXXXX")
  snapshot "$WORK"
  mkdir "$WORK/env"
  for app in $QUELLEN; do cp "$BASE/$app/.env" "$WORK/env/$app.env" || fail ".env von $app fehlt"; done
  out="$LOCAL_DIR/naechtlich/$NAME"
  tar -czf - -C "$WORK" . | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-file "$KEY_FILE" \
      --symmetric --cipher-algo AES256 -o "$out" || fail "Verschlüsseln fehlgeschlagen"
  rm -rf "$WORK"; WORK=""
  # Gegenprobe: lässt sich das Archiv mit der Passphrase öffnen?
  gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$KEY_FILE" -d "$out" 2>/dev/null | tar -tzf - >/dev/null \
    || fail "Gegenprobe fehlgeschlagen: $NAME lässt sich nicht entschlüsseln"

  log "Lade $NAME hoch ($(du -h "$out" | cut -f1)) …"
  dav -o /dev/null -X MKCOL "$(dirname "$WEBDAV_URL")/" || true
  dav -o /dev/null -X MKCOL "$WEBDAV_URL" || true
  HTTP=$(dav -o /dev/null -w "%{http_code}" -T "$out" "$WEBDAV_URL$NAME")
  case "$HTTP" in 200|201|204) ;; *) fail "WebDAV-Upload fehlgeschlagen (HTTP $HTTP) für $NAME" ;; esac
  LOCAL_SIZE=$(stat -c %s "$out")
  REMOTE_SIZE=$(dav -X PROPFIND -H "Depth: 0" "$WEBDAV_URL$NAME" | grep -o "<d:getcontentlength>[0-9]*" | grep -o "[0-9]*$" | head -1)
  [ "$REMOTE_SIZE" = "$LOCAL_SIZE" ] || fail "Upload unvollständig: lokal $LOCAL_SIZE Byte, im IServ ${REMOTE_SIZE:-0} Byte"
  log "  Upload bestätigt ($LOCAL_SIZE Byte)"
fi

# Aufbewahrung im IServ
REMOTE_FILES=$(dav -X PROPFIND -H "Depth: 1" "$WEBDAV_URL" | grep -o 'schulplattform-[0-9-]*\.tar\.gz\.gpg' | sort -u)
if [ -n "$REMOTE_FILES" ]; then
  keep=""
  for f in $REMOTE_FILES; do a=$(age_of "$f") || continue; [ "$a" -le "$KEEP_DAYS" ] && keep="$keep $f"; done
  for target in $ANCHOR_DAYS; do
    best=""; bestd=""
    for f in $REMOTE_FILES; do
      a=$(age_of "$f") || continue
      [ "$a" -le "$KEEP_DAYS" ] && continue
      d=$(( a > target ? a - target : target - a ))
      if [ -z "$bestd" ] || [ "$d" -lt "$bestd" ]; then bestd=$d; best=$f; fi
    done
    [ -n "$best" ] && ! echo " $keep " | grep -q " $best " && keep="$keep $best"
  done
  for f in $REMOTE_FILES; do
    echo " $keep " | grep -q " $f " && continue
    if [ "$MODE" = probe ]; then log "  [Probelauf] im IServ würde entfernt: $f"; continue; fi
    H=$(dav -o /dev/null -w "%{http_code}" -X DELETE "$WEBDAV_URL$f")
    case "$H" in 200|204|404) log "  im IServ entfernt: $f" ;; *) log "  ⚠️ konnte $f nicht entfernen (HTTP $H)" ;; esac
  done
  log "  im IServ behalten: $(echo $keep | wc -w)"
fi

[ "$MODE" = probe ] && { log "Probelauf beendet."; exit 0; }

# lokal nur die neueste nächtliche Sicherung behalten
ls -1t "$LOCAL_DIR"/naechtlich/schulplattform-*.tar.gz.gpg 2>/dev/null | tail -n +2 | xargs -r rm -f
log "✅ nächtlich: $NAME ($(echo $QUELLEN))"
