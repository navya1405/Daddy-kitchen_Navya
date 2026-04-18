---
name: prisma-cli
description: Prisma CLI reference for this repo, based on Prisma's official CLI skill and docs. Use this skill whenever the task involves Prisma command semantics, migrations, client generation, seeding, Studio, or translating official Prisma CLI guidance into this repo's `make`-based workflow.
---

Use this skill for Prisma command and workflow questions in this repo.

## Repo context

- Docs index: `docs/README.md`
- Backend guide: `docs/backend.md`
- Repo workflow wrapper: `Makefile`
- Prisma schema: `packages/db/prisma/schema/`
- Prisma config: `packages/db/prisma.config.ts`

This skill is the repo-local Prisma CLI reference. Use Prisma's official command semantics, but map them onto this repo's `make` targets by default.

## Command mapping for this repo

- `prisma generate` -> `make db-generate <market> [stage]`
- `prisma migrate dev --name <name>` -> `make db-migrate uk [stage] MIGRATION_NAME=<name>`
- `prisma migrate deploy` -> `make db-migrate-deploy <market> [stage]`
- `prisma db push` -> `make db-push <market> [stage]`
- `prisma db seed` -> `make db-seed <market> [stage]`
- `prisma studio` -> `make db-studio <market> [stage]`

## How to use this skill well

1. Start from the repo wrapper command, not raw Prisma CLI, unless the user explicitly asks for raw Prisma commands.
2. Keep market and stage explicit when the operation touches a real database.
3. Use `market-aware-prisma-change` alongside this skill when the task is an actual schema or migration change rather than a command lookup.
4. When the task is about Prisma query code in services, use official Prisma API docs as needed, but still follow this repo's service boundaries.

## Local rules

- Always pass `MIGRATION_NAME=<name>` for `make db-migrate`.
- Use `db-migrate` once on the canonical DB, then `db-migrate-deploy` on the other market DB.
- Prefer `db-seed` over migrations when only seed logic changed.
- Do not default to `db-push` for tracked schema work.

## Verification

After Prisma CLI or migration work, prefer:

```bash
pnpm exec turbo typecheck
```
