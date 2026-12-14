#!/usr/bin/env bash
# Hält das Testsystem an. Mit --daten-loeschen entfernt es zusätzlich die Testkopie (data/, backup/, app.vorher) und die Frist.
#   scripts/stop-merici-test.sh [--trocken] [--daten-loeschen]
# Gilt wie der Wrapper nur für den Container merici-test in einem Ordner mit Marke .testinstallation, nie für „merici“.
set -euo pipefail

TROCKEN=0; LOESCHEN=0
for a in "$@"; do
  case "$a" in --trocken) TROCKEN=1 ;; --daten-loeschen) LOESCHEN=1 ;; *) echo "Aufruf: scripts/stop-merici-test.sh [--trocken] [--daten-loeschen]" >&2; exit 2 ;; esac
done
cd "$(dirname "$0")/.."
HAUPT="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"
ENV_ORDNER="${MERICI_TEST_ENV_ORDNER:-$HAUPT}"
for v in $(compgen -e | grep -E '^(MERICI_|SCHULSERVER_|ANGELEKTRON_|NUTROTTO_|MUSIK_|DEMO_|DEPLOY_)' || true); do unset "$v"; done
export DEPLOY_ENV="$ENV_ORDNER/deploy.test.env"
[ -f "$DEPLOY_ENV" ] || { echo "✗ $DEPLOY_ENV fehlt. Es wird nichts geändert." >&2; exit 1; }
[ "$TROCKEN" = 0 ] || export MERICI_TROCKEN=1
. scripts/deploy-env.sh
deploy_require MERICI_TEST_HOST MERICI_TEST_REMOTE_DIR
HOST="$MERICI_TEST_HOST"; REMOTE_DIR="${MERICI_TEST_REMOTE_DIR%/}"; DOCKER="${MERICI_TEST_DOCKER:-sudo -n /usr/local/bin/docker}"
case "$REMOTE_DIR" in /*) ;; *) echo "✗ MERICI_TEST_REMOTE_DIR muss ein absoluter Pfad sein." >&2; exit 1 ;; esac
remote() {
  if [ "$TROCKEN" = 1 ]; then echo "[trocken] ssh $HOST: $*" >&2; [ -t 0 ] || cat >/dev/null; return 0; fi
  ssh -o BatchMode=yes "$HOST" "$@"
}
# Dieselbe Marke wie beim Deploy: ohne sie wird nichts gelöscht (Schutz vor einem falschen Ordner)
remote "test -f '$REMOTE_DIR/.testinstallation' && grep -qxE 'MERICI_NAME=merici-test' '$REMOTE_DIR/.env'" || {
  echo "✗ $REMOTE_DIR ist keine Testinstallation (Marke .testinstallation, MERICI_NAME=merici-test). Es wird nichts geändert." >&2; exit 1; }
remote "$DOCKER stop merici-test >/dev/null 2>&1 || true; $DOCKER update --restart=no merici-test >/dev/null 2>&1 || true"
echo "✓ merici-test angehalten (kein automatischer Neustart)."
if [ "$LOESCHEN" = 1 ]; then
  remote "set -e; cd '$REMOTE_DIR'; find data -mindepth 1 -maxdepth 1 ! -name .testkopie-ablauf -exec rm -rf {} + ; rm -rf backup app.vorher app.new"
  echo "✓ Testkopie gelöscht (data/, backup/, app.vorher)."
fi
