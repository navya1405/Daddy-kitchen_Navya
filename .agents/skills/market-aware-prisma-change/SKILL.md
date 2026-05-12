---
name: market-aware-prisma-change
description: Make Prisma schema and migration changes safely in this repo's dual-market setup. Use this skill whenever the task involves editing `packages/db/prisma/schema/**`, generating Prisma client changes, planning or creating migrations, applying migrations across UK and IN databases, updating seeds, or following schema changes through `apps/api`, `apps/web`, and `@repo/shared`.
---

Use this skill for Prisma schema and migration work in this repo.

## Repo context

- Backend guide: `docs/backend.md`
- Docs index: `docs/README.md`
- Soft-delete lifecycle: `docs/soft-delete-plan.md`
- Prisma schema directory: `packages/db/prisma/schema/`
- Prisma config: `packages/db/prisma.config.ts`
- Repo workflow wrapper: `Makefile`
- Shared contracts: `packages/shared/src/index.ts`

This repo has dual market databases. Schema changes need a repo-specific workflow, not generic ad hoc Prisma commands.

## Workflow

1. Read the affected schema files and the related service or DTO usage before changing the schema.
2. If a model has or should have `deletedAt`, read `docs/soft-delete-plan.md` before changing fields, uniques, indexes, or FK `onDelete` behavior.
3. Make schema changes under `packages/db/prisma/schema/`.
4. Use repo `make` targets instead of raw Prisma commands unless the user explicitly asks otherwise.
5. Regenerate Prisma client first:
   - `make db-generate <market> [stage]`
6. Create a new migration once on the canonical database, usually `uk` in normal development:
   - `make db-migrate uk [stage] MIGRATION_NAME=<name>`
7. Apply that existing migration to the second market database:
   - `make db-migrate-deploy in [stage]`
8. Update seed data if the schema or required seed assumptions changed:
   - `make db-seed <market> [stage]`
9. Update any affected API services, shared DTOs, or frontend integration code after the schema change.
10. Add or update tests where the schema change affects API behavior.
11. Pair with `prisma-cli` when command semantics or Prisma workflow troubleshooting is the main question.
12. Pair with `api-module-writer` and `api-test-writer` when the schema change also alters API modules and tests.

## Local rules

- Do not use `db-push` as the normal workflow for tracked schema changes.
- Do not create separate migrations per market for the same schema change.
- Do not hand-write migration SQL unless Prisma cannot express the change cleanly.
- Prisma cannot express partial unique indexes; keep soft-delete active-row unique index notes aligned with `docs/soft-delete-plan.md`.
- If TypeScript errors follow a schema change, regenerate the client before assuming the code is wrong.
- Keep Prisma access in services, not controllers.

## Verification

Prefer these checks after meaningful Prisma work:

```bash
pnpm exec turbo typecheck
pnpm --filter @repo/api test
```
