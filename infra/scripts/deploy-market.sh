#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 ]]; then
  printf "Usage: %s <uk|in>\n" "$0"
  exit 1
fi

market="$1"

if [[ "$market" != "uk" && "$market" != "in" ]]; then
  printf "Invalid market '%s'. Use uk or in.\n" "$market"
  exit 1
fi

compose_file="infra/compose/docker-compose.${market}.yml"

if [[ ! -f "$compose_file" ]]; then
  printf "Missing compose file: %s\n" "$compose_file"
  exit 1
fi

docker compose -f "$compose_file" up -d --build

printf "Deployment started for %s using %s\n" "$market" "$compose_file"
