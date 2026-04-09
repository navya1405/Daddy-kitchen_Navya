#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 ]]; then
  printf "Usage: %s <uk|in> [web-url] [api-url]\n" "$0"
  exit 1
fi

market="$1"
web_url="${2:-http://localhost:3000}"
api_url="${3:-http://localhost:3001}"

case "$market" in
  uk)
    web_host="uk.daddyskitchen.localhost"
    api_host="uk-api.daddyskitchen.localhost"
    expected_market="UK"
    ;;
  in)
    web_host="in.daddyskitchen.localhost"
    api_host="in-api.daddyskitchen.localhost"
    expected_market="IN"
    ;;
  *)
    printf "Invalid market '%s'. Use uk or in.\n" "$market"
    exit 1
    ;;
esac

web_payload="$(curl -sS -H "Host: ${web_host}" "${web_url}/health")"
api_payload="$(curl -sS -H "Host: ${api_host}" "${api_url}/api/v1/health")"

node -e '
const expected = process.argv[1];
const webPayload = JSON.parse(process.argv[2]);
const apiPayload = JSON.parse(process.argv[3]);

if (webPayload?.data?.status !== "ok" || apiPayload?.data?.status !== "ok") {
  throw new Error("Health check did not return status=ok");
}

if (webPayload?.data?.market !== expected) {
  throw new Error(`Web market mismatch: expected ${expected}, got ${webPayload?.data?.market}`);
}

if (apiPayload?.data?.market !== expected) {
  throw new Error(`API market mismatch: expected ${expected}, got ${apiPayload?.data?.market}`);
}

console.log(`Smoke checks passed for ${expected}`);
' "$expected_market" "$web_payload" "$api_payload"
