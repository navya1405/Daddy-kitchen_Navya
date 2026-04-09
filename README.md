# Daddy's Kitchen Monorepo

Turborepo workspace for the Daddy's Kitchen platform.

## Apps

- `apps/web` - Next.js customer, admin, and KDS frontend
- `apps/api` - Express API

## Packages

- `packages/config` - shared environment and market config
- `packages/shared` - shared constants, types, helpers, and schemas
- `packages/db` - Prisma schema, client, and seed logic
- `packages/eslint-config` - shared ESLint config
- `packages/typescript-config` - shared TypeScript config

## Quick Start

```bash
pnpm install
make dev uk
```

## Useful Commands

```bash
make dev uk
make dev in
make dev-api uk
make dev-web in
make db-generate uk
make db-migrate-deploy uk
make db-push uk
make phase7-db-verify uk
make lint
make typecheck
```

Create local env files from the tracked examples in `env/` before running market-specific commands.

## Deployment Proof Utilities

- `infra/docker/Dockerfile.api` and `infra/docker/Dockerfile.web` build market deployments from the same codebase.
- `infra/compose/docker-compose.uk.yml` runs UK deployment wiring.
- `infra/compose/docker-compose.in.yml` runs India deployment wiring.
- `bash infra/scripts/deploy-market.sh uk` (or `in`) builds and runs a market deployment.
- `bash infra/scripts/smoke-market.sh uk` (or `in`) validates web/api health and host-based market detection.
