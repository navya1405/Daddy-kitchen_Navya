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
deploy_env_file=".env.deploy"

if [[ ! -f "$compose_file" ]]; then
  printf "Missing compose file: %s\n" "$compose_file"
  exit 1
fi

if [[ -f "$deploy_env_file" ]]; then
  set -a
  # shellcheck disable=SC1090
  . "$deploy_env_file"
  set +a
fi

MARKET="$market"
export MARKET

required_vars=(AWS_REGION ECR_REGISTRY RELEASE_TAG)

for required_var in "${required_vars[@]}"; do
  if [[ -z "${!required_var:-}" ]]; then
    printf "Missing required deployment variable: %s\n" "$required_var"
    printf "Set it in %s or the current shell.\n" "$deploy_env_file"
    exit 1
  fi
done

aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$ECR_REGISTRY"

docker compose -f "$compose_file" pull
docker compose -f "$compose_file" up -d --no-build

printf "Deployment started for %s using %s at tag %s\n" "$market" "$compose_file" "$RELEASE_TAG"
