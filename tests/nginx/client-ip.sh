#!/usr/bin/env bash
# Belegt im echten nginx (Template aus nginx/), welche Client-IP die App sieht:
# CF-Connecting-IP zählt nur aus dem Docker-Netz (cloudflared), sonst die echte Adresse.
set -euo pipefail
cd "$(dirname "$0")/../.."

id="vp-nginx-ip-$$"
dir=$(mktemp -d)
trap 'docker rm -f "$id-app" "$id-web" >/dev/null 2>&1 || true; docker network rm "$id" >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT

# "app" antwortet mit den Headern, die bei ihm ankommen.
cat >"$dir/app.conf" <<'CONF'
server {
    listen 3000;
    location / { default_type text/plain; return 200 "cf=$http_cf_connecting_ip real=$http_x_real_ip xff=$http_x_forwarded_for"; }
}
CONF

docker network create "$id" >/dev/null
subnet=$(docker network inspect "$id" -f '{{(index .IPAM.Config 0).Subnet}}')
docker run -d --name "$id-app" --network "$id" --network-alias app \
  -v "$dir/app.conf:/etc/nginx/conf.d/default.conf:ro" nginx:1-alpine >/dev/null
docker run -d --name "$id-web" --network "$id" -p 0.0.0.0::80 \
  -e TRUSTED_PROXY_CIDR="$subnet" \
  -v "$PWD/nginx/default.conf.template:/etc/nginx/templates/default.conf.template:ro" nginx:1-alpine >/dev/null
sleep 2

port=$(docker port "$id-web" 80/tcp | head -1 | sed 's/.*://')
lan=$(hostname -I | awk '{print $1}')

fail=0
check() { # Name erwartet tatsächlich
  if [[ "$3" == "$2" ]]; then echo "ok   $1"; else echo "FAIL $1: erwartet '$2', erhalten '$3'"; fail=1; fi
}

# 1. Aus dem Docker-Netz (wie cloudflared): CF-Connecting-IP wird übernommen.
ip_web=$(docker inspect "$id-web" -f "{{(index .NetworkSettings.Networks \"$id\").IPAddress}}")
via_net=$(docker run --rm --network "$id" nginx:1-alpine wget -qO- --header 'CF-Connecting-IP: 203.0.113.7' "http://$ip_web/")
check "aus Docker-Netz: CF-Connecting-IP übernommen" "cf=203.0.113.7 real=203.0.113.7 xff=203.0.113.7" "$via_net"

# 2. Aus dem Docker-Netz ohne Header: eigene Adresse, X-Forwarded-For des Clients wird nicht übernommen.
own=$(docker run --rm --network "$id" nginx:1-alpine sh -c "wget -qO- --header 'X-Forwarded-For: 6.6.6.6' http://$ip_web/ ; echo; hostname -i" | tr '\n' ' ')
ip_client=${own##*real=}; ip_client=${ip_client%% *}
check "ohne Header: kein gefälschtes XFF" "cf=$ip_client real=$ip_client xff=$ip_client $ip_client " "$own"

# 3. Von außerhalb des Docker-Netzes (Host/LAN): gefälschte Header zählen nicht.
forged=$(curl -s -H 'CF-Connecting-IP: 6.6.6.6' -H 'X-Forwarded-For: 7.7.7.7' "http://$lan:$port/")
check "LAN: gefälschte Header ignoriert" "cf=$lan real=$lan xff=$lan" "$forged"
exit $fail
