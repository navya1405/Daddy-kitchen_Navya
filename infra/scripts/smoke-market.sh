#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 ]]; then
  printf "Usage: %s <uk|in> [web-url] [api-url]\n" "$0"
  exit 1
fi

market="$1"

case "$market" in
  uk)
    web_host="uk.daddys-kitchen.agri-receipts.in"
    api_host="$web_host"
    default_url="https://uk.daddys-kitchen.agri-receipts.in"
    expected_market="UK"
    ;;
  in)
    web_host="in.daddys-kitchen.agri-receipts.in"
    api_host="$web_host"
    default_url="https://in.daddys-kitchen.agri-receipts.in"
    expected_market="IN"
    ;;
  *)
    printf "Invalid market '%s'. Use uk or in.\n" "$market"
    exit 1
    ;;
esac

web_url="${2:-$default_url}"
api_url="${3:-$web_url}"

web_payload="$(curl -sS -H "Host: ${web_host}" "${web_url}/health")"
api_payload="$(curl -sS -H "Host: ${api_host}" "${api_url}/api/v1/health")"

python3 - "$expected_market" "$web_payload" "$api_payload" <<'PY'
import json
import sys

expected = sys.argv[1]
web_payload = json.loads(sys.argv[2])
api_payload = json.loads(sys.argv[3])

web_data = web_payload.get("data") or {}
api_data = api_payload.get("data") or {}

if web_data.get("status") != "ok":
    raise SystemExit("Web health check did not return status=ok")

if web_data.get("market") != expected:
    raise SystemExit(
        f"Web market mismatch: expected {expected}, got {web_data.get('market')}"
    )

if api_data.get("market") != expected:
    raise SystemExit(
        f"API market mismatch: expected {expected}, got {api_data.get('market')}"
    )

if api_data.get("stopping") is not False:
    raise SystemExit("API is stopping or health payload is invalid")

for dependency in api_data.get("dependencies") or []:
    if dependency.get("required") and dependency.get("status") != "ready":
        raise SystemExit(
            f"Required API dependency is not ready: {dependency.get('name')}"
        )

print(f"Smoke checks passed for {expected}")
PY
