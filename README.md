# Daddy's Kitchen Monorepo

Turborepo workspace for the Daddy's Kitchen platform.

## Requirements

- Node.js 20+
- `pnpm` 9

## Workspace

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

## Common Commands

```bash
make help
make dev uk
make dev in
make dev-api uk
make dev-web uk
make typecheck
make lint
make db-generate uk
make db-migrate uk MIGRATION_NAME=<name>
make db-migrate-deploy in
make db-seed uk
```

## Prisma

This repo uses Prisma from `packages/db`.

- Prisma schema: `packages/db/prisma/schema/`
- Prisma config: `packages/db/prisma.config.ts`
- Prisma client package: `@repo/db`
- Env files: `env/.env.<stage>.<market>`

Use repo `make` targets instead of raw Prisma commands so the right market DB is targeted.

Dual-DB rule for schema changes:

1. Edit schema under `packages/db/prisma/schema/`
2. `make db-generate uk`
3. `make db-migrate uk MIGRATION_NAME=<name>`
4. `make db-migrate-deploy in`
5. Reseed if needed

Do not use `db-push` as a substitute for tracked migrations.

## Docs

- `docs/README.md` - canonical docs map
- `AGENTS.md` - short contributor and AI cheat sheet
- `CLAUDE.md` - short Claude pointer
- `docs/module-resolution.md` - import and package rules
- `docs/frontend.md` - `apps/web` invariants
- `docs/backend.md` - `apps/api` invariants
- `docs/not/infra.md` - deployment, Docker, env strategy

Project skills live in `.agents/skills/`.
