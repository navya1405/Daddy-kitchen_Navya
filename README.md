# Daddy's Kitchen Monorepo

Turborepo workspace for the Daddy's Kitchen platform.

## Requirements

- Node.js 20+
- `pnpm` 9

## Apps

- `apps/web` - Next.js customer, admin, superadmin, and KDS frontend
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
cp env/.env.development.in.example env/.env.development.in
# fill in the real values for your local environment
make db-generate uk
make db-migrate-deploy uk
make db-seed uk
make dev uk
```

Use the matching `env/.env.<stage>.<market>.example` file for the market you want to run, then switch `uk` to `in` in the commands above when needed.

## Prisma And Databases

This repo uses Prisma from `packages/db`.

- Prisma schema: `packages/db/prisma/schema/`
- Prisma config: `packages/db/prisma.config.ts`
- Prisma client package: `@repo/db`
- Env files: `env/.env.<stage>.<market>`

There are two market databases in normal operation:

- `uk`
- `in`

Each `make` command loads the correct `DATABASE_URL` from the selected env file. Use repo `make` targets instead of raw Prisma commands so the right market DB is targeted.

### Command Reference

```bash
make db-generate uk
make db-migrate uk MIGRATION_NAME=menu_item_fulfillment_flags
make db-migrate-deploy uk
make db-push uk
make db-seed uk
make db-studio uk
```

Commands also accept optional stage:

```bash
make db-migrate uk staging
make db-migrate-deploy in production
```

What they do:

- `make db-generate <market> [stage]`
  regenerates Prisma client
- `make db-migrate <market> [stage] MIGRATION_NAME=<name>`
  runs `prisma migrate dev --name <name>`; creates new migration files and applies them to that DB
- `make db-migrate-deploy <market> [stage]`
  runs `prisma migrate deploy`; applies existing migrations only
- `make db-push <market> [stage]`
  runs `prisma db push`; use sparingly for throwaway sync, not normal tracked migrations
- `make db-seed <market> [stage]`
  seeds that market DB
- `make db-studio <market> [stage]`
  opens Prisma Studio for that market DB

### Correct Dual-DB Migration Flow

For schema changes, do not create separate migrations per market.

1. Edit Prisma schema under `packages/db/prisma/schema/`.
2. Regenerate client.
3. Create migration once on one canonical DB, usually `uk` in development.
4. Apply that same migration to the other market DB with `migrate deploy`.
5. Reseed if needed.

Example:

```bash
make db-generate uk
make db-migrate uk MIGRATION_NAME=menu_item_fulfillment_flags
make db-migrate-deploy in
make db-seed uk
make db-seed in
```

### Important Rules

- Do not hand-write migration SQL for normal schema changes that Prisma can generate.
- Do not use `db-push` as a substitute for proper tracked migrations.
- If TypeScript errors mention missing Prisma fields after a schema change, run `make db-generate <market>` before debugging further.
- If only seed logic changed and schema did not, you usually need `make db-seed <market>`, not `make db-migrate`.
- `make db-migrate` is intentionally non-interactive in this repo. Always pass `MIGRATION_NAME=<name>`.
- Use `make help` to see supported market/stage combinations.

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
