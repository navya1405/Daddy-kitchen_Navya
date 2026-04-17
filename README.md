# Daddy's Kitchen Monorepo

Turborepo workspace for the Daddy's Kitchen platform.

## Requirements

- Node.js 20+
- `pnpm` 9

## Apps

- `apps/web` - Next.js customer, admin, and KDS frontend
- `apps/api` - Express API

## Packages

- `packages/config` - shared environment and market config
- `packages/shared` - shared constants, types, helpers, and schemas
- `packages/db` - Prisma schema, client, and seed logic
- `packages/eslint-config` - shared ESLint config
- `packages/typescript-config` - shared TypeScript config

All internal packages export raw TypeScript source with `moduleResolution: "Bundler"`. No `dist/` build step is required for development. See `docs/module-resolution.md` for details.

## Quick Start

```bash
pnpm install
cp env/.env.development.uk.example env/.env.development.uk
# fill in the real values for your local environment
make db-generate uk
make db-migrate-deploy uk
make db-seed uk
make dev uk
```

Use the matching `env/.env.<stage>.<market>.example` file for the market you want to run, then switch `uk` to `in` in the commands above when needed.

## Useful Commands

```bash
make help
make dev uk
make dev in
make dev-api uk
make dev-web in
make build uk production
make db-generate uk
make db-migrate uk
make db-migrate-deploy uk
make db-seed uk
make db-studio uk
make db-push uk
make lint
make typecheck
make format
```

Create local env files from the tracked examples in `env/` before running market-specific commands.

## Docs

- `docs/frontend.md` is the authoritative guide for the Next.js web app (`apps/web`) — setup, architecture, auth, data fetching, state, and component recipes
- `docs/backend.md` explains how the Express API is structured, starts, and handles requests
- `docs/architecture.md` captures the cross-cutting repo conventions
- `docs/module-resolution.md` explains the workspace's source-export import strategy
- `AGENTS.md` is the short-form contributor cheatsheet (AI and human)
- `docs/README.md` explains which docs are active versus archived local references

## Deployment Proof Utilities

- `infra/docker/Dockerfile.api` and `infra/docker/Dockerfile.web` build market deployments from the same codebase.
- `infra/compose/docker-compose.uk.yml` runs UK deployment wiring.
- `infra/compose/docker-compose.in.yml` runs India deployment wiring.
- `bash infra/scripts/deploy-market.sh uk` (or `in`) builds and runs a market deployment.
- `bash infra/scripts/smoke-market.sh uk` (or `in`) validates web/api health and host-based market detection.
