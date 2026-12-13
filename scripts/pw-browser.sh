#!/usr/bin/env bash
# Playwright-Browser-Server im Docker; nur an 127.0.0.1, damit er im LAN nicht erreichbar ist.
set -euo pipefail
exec docker run --rm --network host --init --ipc=host --name "pw-videoportal-$E2E_SLUG" \
  mcr.microsoft.com/playwright:v1.66.0-noble \
  npx -y playwright@1.66.0 run-server --port "$PW_PORT" --host 127.0.0.1
