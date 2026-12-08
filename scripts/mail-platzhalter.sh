#!/usr/bin/env bash
# Fügt in die .env der drei Apps auf dem Schulserver leere Platzhalter für den Mailversand ein.
# Leere Werte zählen wie „nicht gesetzt“ (Probelauf bleibt, bis SMTP_HOST ausgefüllt ist).
# Steht in einer .env schon SMTP_HOST (auch auskommentiert), bleibt sie unverändert.
# Danach: Werte auf dem Server ergänzen und die App neu deployen (oder nur den Container neu starten).
set -euo pipefail
cd "$(dirname "$0")/.."
source deploy.local.env

BLOCK='
# ---------------------------------------------------------------------------
# E-Mail-Benachrichtigungen (packages/kern/server/mail)
# Leer = Probelauf, Mails werden nur protokolliert. Zum Versand mindestens SMTP_HOST, SMTP_USER und SMTP_PASS ausfüllen.
# SMTP_PORT: 587 (STARTTLS, Vorgabe) oder 465 (TLS). SMTP_SECURE leer lassen = passend zum Port.
# MAIL_FROM leer = merici@ plus SMTP_HOST
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
SMTP_SECURE='

for dir in "$MERICI_REMOTE_DIR" "$ANGELEKTRON_REMOTE_DIR" "$NUTROTTO_REMOTE_DIR" ${MUSIK_REMOTE_DIR:+"$MUSIK_REMOTE_DIR"}; do
  # der Block kommt über stdin, damit keine Anführungszeichen verloren gehen
  printf '%s\n' "$BLOCK" | ssh "$SCHULSERVER_HOST" "f='$dir/.env'
    if grep -qE '^#? *SMTP_HOST' \"\$f\"; then echo \"= \$f: Maileinstellungen schon vorhanden, unverändert\"
    else cp \"\$f\" \"\$f.vor-mail\" && cat >> \"\$f\" && echo \"✓ \$f: Platzhalter ergänzt (Sicherung: .env.vor-mail)\"; fi"
done
