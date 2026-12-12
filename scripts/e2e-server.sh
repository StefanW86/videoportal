#!/usr/bin/env bash
# Compose-Stack eines Geräts im Vordergrund; SIGTERM von Playwright räumt ihn ab.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/e2e-lib.sh

device=$1
case $device in
  hoch) port=$E2E_PORT_HOCH ;;
  quer) port=$E2E_PORT_QUER ;;
  iphone) port=$E2E_PORT_IPHONE ;;
  *) echo "Unbekanntes Gerät: $device" >&2; exit 2 ;;
esac
export HOST_PORT=$port KURSE_HOST_DIR=./tests/fixtures/kurse

log=".e2e-$device.log"
# Im Hintergrund + wait, damit der Trap sofort greift statt erst nach Ende von `up`.
# Ausgabe ins Log; nur wenn der Stack scheitert, landet sie in der Konsole.
trap 'e2e_compose "$device" --progress quiet down >>"$log" 2>&1; exit 0' TERM INT
e2e_compose "$device" --progress quiet up --no-build >"$log" 2>&1 &
wait $! || { cat "$log" >&2; exit 1; }
