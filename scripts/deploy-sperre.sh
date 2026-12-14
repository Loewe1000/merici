# Sperre der Produktions-Deploy-Skripte: gedeployt wird nur der Stand von main.
# Gebrauch (nach dem Wechsel in die Wurzel des Repos, vor dem Laden der Einstellungen):
#   . scripts/deploy-sperre.sh
#   deploy_nur_main            # Abbruch, wenn der ausgecheckte Branch nicht main ist
#   deploy_nur_main test       # nur deploy-merici-alle.sh: Ausnahme für das Testsystem (siehe unten)
#
# Hintergrund: Die Skripte laden immer HEAD des ausgecheckten Standes hoch (git archive … HEAD). Auf einem Entwicklungszweig
# würde so ungeprüfter Code in die Produktion gehen. Eine bloße Umgebungsvariable hebt die Sperre deshalb nicht auf.
#
# Die Ausnahme „test“ gilt nur, wenn ALLES zutrifft:
#   - MERICI_TEST_DEPLOY=1
#   - DEPLOY_ENV zeigt auf eine Datei namens deploy.test.env (nie auf deploy.local.env der Produktion)
#   - MERICI_NAME=merici-test
# Dazu muss auf dem Server die Marker-Datei .testinstallation im Zielordner liegen und dessen .env MERICI_NAME=merici-test
# tragen; das prüft deploy_testmarke_pruefen vor dem ersten Schreibzugriff (der Server entscheidet, nicht eine lokale Datei).

# Zweig des Repos, in dem dieses Skript liegt (nicht des Arbeitsordners des Aufrufers)
DEPLOY_SPERRE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
deploy_branch() { git -C "$DEPLOY_SPERRE_DIR" symbolic-ref --short -q HEAD 2>/dev/null || true; }

deploy_nur_main() {
  local erlaubt="${1:-}" branch
  branch="$(deploy_branch)"
  [ "$branch" = main ] && return 0
  # Ein CI-Lauf auf main kann ohne lokalen Zweig ausgecheckt sein (losgelöster HEAD); der Nacht-Deploy läuft nur auf main
  if [ -z "$branch" ] && [ "${GITHUB_ACTIONS:-}" = true ] && [ "${GITHUB_REF:-}" = refs/heads/main ]; then return 0; fi
  if [ "$erlaubt" = test ] && [ "${MERICI_TEST_DEPLOY:-}" = 1 ] \
     && [ "$(basename "${DEPLOY_ENV:-}")" = deploy.test.env ] && [ "${MERICI_NAME:-}" = merici-test ]; then
    return 0
  fi
  echo "✗ Deploy nur von main: ausgecheckt ist „${branch:-losgelöster HEAD}“. Es wurde nichts hochgeladen oder geändert." >&2
  echo "  Das Testsystem wird mit scripts/deploy-merici-test.sh bereitgestellt (eigene Einstellungen in deploy.test.env)." >&2
  exit 1
}

deploy_ist_main() {
  [ "$(deploy_branch)" = main ] && return 0
  [ -z "$(deploy_branch)" ] && [ "${GITHUB_ACTIONS:-}" = true ] && [ "${GITHUB_REF:-}" = refs/heads/main ] && return 0
  return 1
}

# Testlauf: auf einem anderen Zweig als main oder ausdrücklich über den Wrapper (MERICI_TEST_DEPLOY=1, auch auf main). Nur dann gelten
# die Schutzprüfungen für das Testsystem unten; ein Produktionslauf von main (ohne die Variable) bleibt unberührt.
deploy_testlauf() { [ "${MERICI_TEST_DEPLOY:-}" = 1 ] || ! deploy_ist_main; }

# Ausnahme „test“ auf einem anderen Zweig als main: der Server muss bestätigen, dass der Zielordner eine Testinstallation ist
# und dass sie die Produktion nicht berühren kann. Braucht die Funktion remote() des aufrufenden Skripts (ein Befehl auf dem
# Server) und die Variable DOCKER. Ohne Ausnahme (Zweig main) ohne Wirkung. Geprüft wird gegen den Server, nie gegen lokale Dateien:
#   - Marke .testinstallation, .env mit MERICI_NAME=merici-test, MERICI_PORT, MERICI_CPUS und MERICI_MEM (Pflicht-Limits),
#     KI_ANBIETER=aus und ohne SMTP_HOST
#   - der Zielordner ist nicht der /data-Mount des laufenden Containers „merici“
#   - der Port ist frei (oder gehört schon dem Testcontainer) und nicht der veröffentlichte Port von „merici“
#   - merkt sich die Image-ID von „merici“; deploy_testsystem_nachher vergleicht sie am Ende
# Im Trockenlauf (MERICI_TROCKEN=1) druckt remote() die Befehle und liefert nichts: die Vergleiche entfallen dann.
deploy_testmarke_pruefen() {
  local ordner="$1" env="$1/.env" port ist
  deploy_testlauf || return 0
  remote "test -f '$ordner/.testinstallation'" || {
    echo "✗ $ordner trägt keine Marke .testinstallation: kein Testsystem, auf diesem Zweig wird dort nichts geändert." >&2; exit 1; }
  remote "grep -qxE 'MERICI_NAME=merici-test' '$env' && grep -qE '^MERICI_PORT=[0-9]+\$' '$env'" || {
    echo "✗ $env hat nicht MERICI_NAME=merici-test und MERICI_PORT. Es wird nichts geändert." >&2; exit 1; }
  remote "grep -qE '^MERICI_CPUS=[0-9.]+\$' '$env' && grep -qE '^MERICI_MEM=[0-9]+[mMgG]\$' '$env'" || {
    echo "✗ $env hat keine Grenzen MERICI_CPUS und MERICI_MEM (Pflicht beim Testsystem, es darf die Produktion nicht verlangsamen). Es wird nichts geändert." >&2; exit 1; }
  remote "grep -qxE 'KI_ANBIETER=aus' '$env' && ! grep -qE '^SMTP_HOST=.+' '$env'" || {
    echo "✗ $env braucht KI_ANBIETER=aus und darf kein SMTP_HOST haben (kein Versand aus dem Testsystem). Es wird nichts geändert." >&2; exit 1; }
  if [ "${MERICI_TROCKEN:-}" = 1 ]; then
    echo "  (Trockenlauf: Mount, Port und Image-ID von merici werden nur im echten Lauf verglichen)"
    return 0
  fi
  port="$(remote "grep -E '^MERICI_PORT=' '$env' | tail -n 1 | cut -d= -f2-" | tr -d '\r\n "')"
  [ -n "$port" ] || { echo "✗ MERICI_PORT nicht lesbar. Es wird nichts geändert." >&2; exit 1; }
  ist="$(remote "p=\$($DOCKER inspect merici --format '{{range .Mounts}}{{if eq .Destination \"/data\"}}{{.Source}}{{end}}{{end}}' 2>/dev/null || true)
    if [ -n \"\$p\" ] && [ \"\$(readlink -f \"\$p\")\" = \"\$(readlink -f '$ordner/data')\" ]; then echo GLEICH; fi" | tr -d '\r\n ')"
  [ -z "$ist" ] || { echo "✗ $ordner/data ist der Datenordner des Produktionscontainers „merici“. Es wird nichts geändert." >&2; exit 1; }
  if [ -n "$(remote "$DOCKER port merici 8787/tcp 2>/dev/null | grep -E ':$port\$' || true")" ]; then
    echo "✗ Port $port ist der veröffentlichte Port des Produktionscontainers „merici“. Es wird nichts geändert." >&2; exit 1
  fi
  if remote "ss -ltn 2>/dev/null | awk '{print \$4}' | grep -qE '[:.]$port\$'" \
     && [ -z "$(remote "$DOCKER ps -q --filter 'name=^merici-test\$' 2>/dev/null || true")" ]; then
    echo "✗ Port $port ist auf dem Server belegt, und nicht vom Testcontainer. Es wird nichts geändert." >&2; exit 1
  fi
  DEPLOY_PROD_IMAGE_VORHER="$(remote "$DOCKER inspect merici --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
}

# Am Ende eines Testsystem-Laufs: die Image-ID des Produktionscontainers ist unverändert
deploy_testsystem_nachher() {
  deploy_testlauf || return 0
  [ "${MERICI_TROCKEN:-}" = 1 ] && return 0
  local nachher
  nachher="$(remote "$DOCKER inspect merici --format '{{.Image}}' 2>/dev/null || true" | tr -d '\r\n ')"
  if [ "$nachher" != "${DEPLOY_PROD_IMAGE_VORHER:-}" ]; then
    echo "✗ ALARM: Das Image des Produktionscontainers „merici“ hat sich während des Testlaufs geändert (vorher ${DEPLOY_PROD_IMAGE_VORHER:-keins}, nachher ${nachher:-keins}). Sofort prüfen." >&2
    exit 3
  fi
  echo "  Produktionscontainer „merici“ unverändert (Image-ID gleich)."
}

# Vor dem Start des Testcontainers: die Kopie ist bereinigt und geprüft (Marke data/.testkopie-geprueft mit dem Hash der Datenbank
# zur Zeit der Prüfung). Nach dem ersten Start gilt .testkopie-gestartet: spätere Updates ändern die Datenbank und die Marke bleibt.
deploy_testkopie_marke_pruefen() {
  local ordner="$1"
  deploy_testlauf || return 0
  remote "set -e; cd '$ordner/data'
    [ -f .testkopie-geprueft ] || { echo '✗ data/.testkopie-geprueft fehlt: die Kopie wurde nicht bereinigt und geprüft (scripts/deploy-merici-test.sh kopie). Kein Start.' >&2; exit 1; }
    [ -f .testkopie-ablauf ] || { echo '✗ data/.testkopie-ablauf fehlt. Kein Start.' >&2; exit 1; }
    if [ ! -f .testkopie-gestartet ]; then
      ist=\$(sha256sum merici.sqlite | cut -d' ' -f1)
      [ \"\$ist\" = \"\$(cut -d' ' -f1 .testkopie-geprueft)\" ] || { echo '✗ Die Datenbank weicht von der geprüften Kopie ab (Marke .testkopie-geprueft). Kein Start.' >&2; exit 1; }
    fi" || exit 1
}
