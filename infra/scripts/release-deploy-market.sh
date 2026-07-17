#!/usr/bin/env bash

set -euo pipefail

usage() {
  cat <<'EOF'
Usage: infra/scripts/release-deploy-market.sh <uk|in> [options]

Build, push, deploy, and smoke-test a market release from the local machine.

Options:
  --tag <tag>          Use an explicit RELEASE_TAG instead of auto-generating one.
  --skip-typecheck     Skip pnpm exec turbo typecheck.
  --skip-smoke         Skip the final public smoke check.
  -h, --help           Show this help.

Environment:
  AWS_PROFILE          Local AWS CLI profile. Defaults to ajay-dk.
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
                       Optional override for the web build publishable key.
  NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY
                       Google Maps browser key baked into the web build for the
                       interactive map, Places autocomplete, and reverse geocoding.
EOF
}

if [[ $# -lt 1 ]]; then
  usage
  exit 1
fi

market="$1"
shift

release_tag=""
skip_typecheck="false"
skip_smoke="false"
stripe_publishable_key="${NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:-}"
# Shared across UK + IN; public browser key, restricted by HTTP referrer + API.
google_maps_browser_key="${NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY:-AIzaSyAccBb214CeC8pUCTdEtmG7_Pz_ALsDizo}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag)
      if [[ $# -lt 2 || -z "$2" ]]; then
        printf "Missing value for --tag\n" >&2
        exit 1
      fi
      release_tag="$2"
      shift 2
      ;;
    --skip-typecheck)
      skip_typecheck="true"
      shift
      ;;
    --skip-smoke)
      skip_smoke="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      printf "Unknown option: %s\n" "$1" >&2
      usage
      exit 1
      ;;
  esac
done

case "$market" in
  uk)
    aws_region="eu-west-2"
    ec2_host="ubuntu@35.176.205.67"
    ec2_key="${HOME}/.ssh/dk-prod-uk-key.pem"
    public_url="https://uk.daddys-kitchen.agri-receipts.in"
    stripe_publishable_key="pk_live_51TTcmuDnjUIi7ZVnajcYdHiJrAlDjZTgZEIwLDlZnNyKrRfOGqczKppw7QuVs5IDxcFxU0XoqZ2aETrGYyAMgNMC00iswyXOD4"
    stripe_enabled="true"
    ;;
  in)
    aws_region="ap-south-1"
    ec2_host="ubuntu@52.66.118.153"
    ec2_key="${HOME}/.ssh/dk-prod-in-key.pem"
    public_url="https://in.daddys-kitchen.agri-receipts.in"
    stripe_publishable_key="pk_live_51TTcmuDnjUIi7ZVnajcYdHiJrAlDjZTgZEIwLDlZnNyKrRfOGqczKppw7QuVs5IDxcFxU0XoqZ2aETrGYyAMgNMC00iswyXOD4"
    ;;
  *)
    printf "Invalid market '%s'. Use uk or in.\n" "$market" >&2
    exit 1
    ;;
esac

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "${script_dir}/../.." && pwd)"
aws_profile="${AWS_PROFILE:-ajay-dk}"
aws_account_id="135755362643"
ecr_registry="${aws_account_id}.dkr.ecr.${aws_region}.amazonaws.com"
app_dir="/opt/daddys-kitchen"

aws_args=(--profile "$aws_profile" --region "$aws_region")

cd "$repo_root"

if [[ -z "$release_tag" ]]; then
  git_sha="$(git rev-parse --short=12 HEAD)"
  if git diff --quiet && git diff --cached --quiet; then
    release_tag="$git_sha"
  else
    release_tag="${git_sha}-$(date -u +%Y%m%d%H%M%S)"
  fi
fi

api_image="${ecr_registry}/daddys-kitchen/${market}/api:${release_tag}"
web_image="${ecr_registry}/daddys-kitchen/${market}/web:${release_tag}"

printf "Market: %s\n" "$market"
printf "Region: %s\n" "$aws_region"
printf "Release tag: %s\n" "$release_tag"
printf "Public URL: %s\n" "$public_url"

if [[ ! -f "$ec2_key" ]]; then
  printf "Missing EC2 key: %s\n" "$ec2_key" >&2
  exit 1
fi

for repo in api web; do
  if aws ecr describe-images "${aws_args[@]}" \
    --repository-name "daddys-kitchen/${market}/${repo}" \
    --image-ids "imageTag=${release_tag}" >/dev/null 2>&1; then
    printf "ECR tag already exists and tags are immutable: daddys-kitchen/%s/%s:%s\n" \
      "$market" "$repo" "$release_tag" >&2
    printf "Choose a new tag with --tag or deploy the existing tag from EC2.\n" >&2
    exit 1
  fi
done

if [[ "$skip_typecheck" != "true" ]]; then
  pnpm exec turbo typecheck
fi

docker buildx build \
  --platform linux/amd64 \
  -f infra/docker/Dockerfile.api \
  -t "$api_image" \
  --load \
  .

web_build_args=(
  --build-arg "NEXT_PUBLIC_API_URL=${public_url}"
  --build-arg "NEXT_PUBLIC_API_BASE_PATH=/api/v1"
  --build-arg "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=${stripe_publishable_key}"
  --build-arg "NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY=${google_maps_browser_key}"
)

docker buildx build \
  --platform linux/amd64 \
  "${web_build_args[@]}" \
  -f infra/docker/Dockerfile.web \
  -t "$web_image" \
  --load \
  .

aws ecr get-login-password "${aws_args[@]}" \
  | docker login --username AWS --password-stdin "$ecr_registry"

docker push "$api_image"
docker push "$web_image"

aws ecr describe-images "${aws_args[@]}" \
  --repository-name "daddys-kitchen/${market}/api" \
  --image-ids "imageTag=${release_tag}" >/dev/null

aws ecr describe-images "${aws_args[@]}" \
  --repository-name "daddys-kitchen/${market}/web" \
  --image-ids "imageTag=${release_tag}" >/dev/null

ssh -i "$ec2_key" "$ec2_host" \
  "cd '$app_dir' && unset AWS_PROFILE AWS_DEFAULT_PROFILE && sed -i '/^AWS_PROFILE=/d;/^AWS_DEFAULT_PROFILE=/d' .env.deploy && sed -i 's/^RELEASE_TAG=.*/RELEASE_TAG=${release_tag}/' .env.deploy && infra/scripts/deploy-market.sh '$market' && docker compose -f 'infra/compose/docker-compose.${market}.yml' ps"

if [[ "$skip_smoke" != "true" ]]; then
  infra/scripts/smoke-market.sh "$market" "$public_url"
fi

printf "Release deployed for %s at tag %s\n" "$market" "$release_tag"
