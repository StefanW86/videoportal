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
