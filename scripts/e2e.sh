#!/usr/bin/env bash
# Startet Playwright mit freien Ports für die drei Geräte-Stacks und den Browser-Server.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/e2e-lib.sh

free_ports() {
  local used port found=()
  used=$(ss -ltnH | awk '{print $4}' | sed -E 's/.*:([0-9]+)$/\1/')
  while ((${#found[@]} < $1)); do
    port=$((20000 + RANDOM % 40000))
    if ! grep -qx "$port" <<<"$used" && [[ " ${found[*]} " != *" $port "* ]]; then
      found+=("$port")
    fi
  done
  echo "${found[@]}"
}

read -r E2E_PORT_HOCH E2E_PORT_QUER E2E_PORT_IPHONE PW_PORT < <(free_ports 4)
export E2E_PORT_HOCH E2E_PORT_QUER E2E_PORT_IPHONE PW_PORT

npm run --silent fixtures
exec npx playwright test --reporter=line --trace off "$@"
