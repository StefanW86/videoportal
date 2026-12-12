#!/usr/bin/env bash
# Lint, Typecheck, Unit/Integration und E2E; zeigt nur Fehler und Zusammenfassungen.
set -euo pipefail
cd "$(dirname "$0")/.."

quiet() {
  local out
  if ! out=$("$@" 2>&1); then
    printf '%s\n' "$out"
    echo "FEHLGESCHLAGEN: $*" >&2
    exit 1
  fi
  echo "ok: $*"
}

quiet npm run --silent lint
quiet npm run --silent typecheck
npm test --silent
flock "${TMPDIR:-/tmp}/e2e.lock" scripts/test-nginx.sh
flock "${TMPDIR:-/tmp}/e2e.lock" npm run --silent e2e -- "$@"
