#!/usr/bin/env bash
# build: Image für alle Geräte-Stacks des Branches; reset: Stacks samt DB-Volumes entfernen;
# clean: zusätzlich Image und Browser-Container entfernen.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/e2e-lib.sh

case ${1:-} in
  build)
    e2e_compose hoch build app
    ;;
  reset | clean)
    for device in "${E2E_DEVICES[@]}"; do
      e2e_compose "$device" down -v --remove-orphans
    done
    if [[ $1 == clean ]]; then
      docker rm -f "pw-videoportal-$E2E_SLUG" >/dev/null 2>&1 || true
      docker image rm -f "$APP_IMAGE" >/dev/null 2>&1 || true
    fi
    ;;
  *)
    echo "Aufruf: $0 build|reset|clean" >&2
    exit 2
    ;;
esac
