# Gemeinsame Werte der E2E-Skripte (wird per `.` eingebunden).
E2E_SLUG=${E2E_SLUG:-$(git branch --show-current | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')}
export E2E_SLUG
export APP_IMAGE="videoportal-e2e-$E2E_SLUG"
E2E_DEVICES=(hoch quer iphone)

e2e_compose() {
  local device=$1
  shift
  docker compose -p "videoportal-e2e-$E2E_SLUG-$device" -f compose.yaml "$@"
}

free_ports() {
  local used port found=() low
  # Unterhalb des ephemeren Bereichs, sonst kollidieren wir mit ausgehenden Verbindungen.
  read -r low _ </proc/sys/net/ipv4/ip_local_port_range
  used=$(ss -ltnH | awk '{print $4}' | sed -E 's/.*:([0-9]+)$/\1/')
  while ((${#found[@]} < $1)); do
    port=$((10000 + RANDOM % (low - 10000)))
    if ! grep -qx "$port" <<<"$used" && [[ " ${found[*]} " != *" $port "* ]]; then
      found+=("$port")
    fi
  done
  echo "${found[@]}"
}
