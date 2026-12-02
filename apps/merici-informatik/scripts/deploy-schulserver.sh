#!/usr/bin/env bash
# Deploy dieser App auf den Schulserver. Der Ablauf steht in scripts/deploy-app.sh (für alle Apps gleich),
# alle drei Apps auf einmal: scripts/deploy-alle.sh. Schalter: ALLOW_DIRTY=1, SKIP_CHECK=1, KEEP_BACKUPS=n.
exec "$(dirname "$0")/../../../scripts/deploy-app.sh" informatik "$@"
