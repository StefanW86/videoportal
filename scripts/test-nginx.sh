#!/usr/bin/env bash
# nginx-Integrationstest gegen einen kurzlebigen E2E-Stack (Gerät hoch, Image aus `npm run e2e:build`).
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/e2e-lib.sh

read -r E2E_PORT_HOCH < <(free_ports 1)
E2E_MEDIA_SECRET=$(openssl rand -hex 32)
export E2E_PORT_HOCH E2E_MEDIA_SECRET

npm run --silent fixtures
scripts/e2e-server.sh hoch &
pid=$!
trap 'kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null || true' EXIT

for _ in $(seq 120); do
  curl -sf "http://localhost:$E2E_PORT_HOCH/api/health" >/dev/null && break
  kill -0 "$pid" 2>/dev/null || { echo "Stack nicht gestartet" >&2; exit 1; }
  sleep 1
done
E2E_BASE_URL="http://localhost:$E2E_PORT_HOCH" npx vitest run tests/integration/nginx.test.ts \
  --reporter=dot --silent=passed-only
