#!/usr/bin/env bash
# Startet Playwright mit freien Ports für die drei Geräte-Stacks und den Browser-Server.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/e2e-lib.sh

read -r E2E_PORT_HOCH E2E_PORT_QUER E2E_PORT_IPHONE PW_PORT < <(free_ports 4)
# Dasselbe Secret signiert in den Specs und prüft in den Stacks (scripts/e2e-server.sh).
E2E_MEDIA_SECRET=$(openssl rand -hex 32)
export E2E_PORT_HOCH E2E_PORT_QUER E2E_PORT_IPHONE PW_PORT E2E_MEDIA_SECRET

npm run --silent fixtures
exec npx playwright test --reporter=line --trace off "$@"
