# Lädt die Deploy-Einstellungen (Server, Pfade, Adressen) aus einer nicht eingecheckten Datei.
# Gebrauch in den Deploy-Skripten (nach dem Wechsel in die Monorepo-Wurzel):
#   . scripts/deploy-env.sh
#   deploy_require SCHULSERVER_HOST MERICI_REMOTE_DIR MERICI_PUBLIC_URL
# Die Datei ist deploy.local.env in der Wurzel (Vorlage: deploy.example.env) oder der Pfad in DEPLOY_ENV.
# Schon gesetzte Umgebungsvariablen haben Vorrang vor der Datei (z. B. SCHULSERVER_HOST=... scripts/deploy-schulserver.sh).

DEPLOY_ENV_FILE="${DEPLOY_ENV:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/deploy.local.env}"

if [ ! -f "$DEPLOY_ENV_FILE" ]; then
  echo "✗ Deploy-Einstellungen fehlen: $DEPLOY_ENV_FILE" >&2
  echo "  Vorlage kopieren und ausfüllen:  cp deploy.example.env deploy.local.env   (die Datei wird nicht eingecheckt)" >&2
  echo "  Eine andere Datei geben Sie mit DEPLOY_ENV=/Pfad/zur/Datei an." >&2
  exit 1
fi

while IFS= read -r _line || [ -n "$_line" ]; do
  case "$_line" in ''|\#*) continue ;; esac
  _key="${_line%%=*}"
  _val="${_line#*=}"
  _val="${_val%\"}"; _val="${_val#\"}"
  case "$_key" in *[!A-Za-z0-9_]*|'') continue ;; esac
  [ -n "${!_key+x}" ] || export "$_key=$_val"
done < "$DEPLOY_ENV_FILE"
unset _line _key _val

deploy_require() {
  local _missing=0 _name
  for _name in "$@"; do
    if [ -z "${!_name:-}" ]; then
      echo "✗ $_name fehlt in $DEPLOY_ENV_FILE (Vorlage: deploy.example.env)." >&2
      _missing=1
    fi
  done
  [ "$_missing" = 0 ] || exit 1
}
