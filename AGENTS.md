# Agents Guide

Instructions for AI agents working in this codebase.

## Module Resolution

This monorepo uses **source exports with Bundler resolution**. Read `docs/module-resolution.md` for full details.

Key rules:

- All internal packages export raw `.ts` source, not compiled `dist/`
- Use `moduleResolution: "Bundler"` in all tsconfigs
- Use **extensionless** relative imports (`./foo`, not `./foo.js`)
- Import workspace packages by name (`@repo/shared`), never by relative path across package boundaries
- Do not add build steps to internal packages for consumption — consumers transpile source directly

## Workspace Structure

```
apps/web     → Next.js (transpilePackages for @repo/* packages)
apps/api     → Express via tsx
packages/shared  → constants, types, Zod schemas
packages/config  → env parsing, market runtime config
packages/db      → Prisma client, schema, seed
```

## Code Conventions

- See `docs/architecture.md` for full conventions
- See `docs/backend.md` for the current `apps/api` server setup, request flow, and backend module boundaries
- See `docs/frontend.md` for `apps/web` structure, auth, data fetching, state, and component recipes — **read before changing anything in the web app**
- API responses use `{ data }` / `{ error }` envelope from `@repo/shared`
- Money in minor units (`priceMinor`)
- camelCase in API payloads
- Prisma is DB source of truth — do not expose raw Prisma models in API responses
- Auth lives in `apps/web` (Better Auth) — authorization lives in `apps/api` + DB
- Role-scoped themes via `[data-role="<role>"]` blocks in `globals.css` + a per-role `layout.tsx` wrapper. See `docs/frontend.md` §4.1

## Repo-Local Skills

- Canonical repo-local skills live in `.agents/skills/`
- Claude Code mirrors live in `.claude/skills/` and are refreshed with `pnpm skills:sync`
- Cursor adapters live in `.cursor/rules/` and should point back to `.agents/skills/`
- Prefer updating the canonical `.agents/skills/<name>/SKILL.md` first when refining a team workflow

## Before Making Changes

- Run `turbo typecheck` to verify — must pass with zero errors
- Do not add `.js` extensions to imports in source-exported packages
- Do not create `dist/` output for `@repo/shared`, `@repo/config`, or `@repo/db`
- Do not remove `transpilePackages` from `apps/web/next.config.ts`

## Prisma Workflow

- Prisma schema lives under `packages/db/prisma/schema/`
- Prisma config is `packages/db/prisma.config.ts`
- This repo has dual market databases. In normal dev flow, `uk` and `in` point at different databases via `env/.env.<stage>.<market>`
- Always use repo `make` targets for Prisma so the correct env file is loaded. Do not run ad hoc Prisma commands unless the user explicitly asks for that
- `make db-generate <market> [stage]` regenerates Prisma client for that market env
- `make db-migrate <market> [stage] MIGRATION_NAME=<name>` runs `prisma migrate dev --name <name>`. Use this only on one canonical database when creating a new migration
- `make db-migrate-deploy <market> [stage]` runs `prisma migrate deploy`. Use this to apply existing migrations to the other market database(s)
- `make db-push <market> [stage]` is for temporary schema syncing only. Do not use it for normal tracked schema changes when migration history should be preserved
- `make db-seed <market> [stage]` seeds that market database
- `make db-studio <market> [stage]` opens Prisma Studio against that market database
- When changing Prisma schema, preferred flow is:
  1. Edit files in `packages/db/prisma/schema/`
  2. Run `make db-generate uk`
  3. Run `make db-migrate uk MIGRATION_NAME=<name>` to create and apply migration on canonical DB
  4. Run `make db-migrate-deploy in` to apply same migration to second DB
  5. Run `make db-seed uk` / `make db-seed in` if seed data changed
  6. Run `make typecheck`
- Do not hand-write migration SQL if Prisma can generate it from schema change. Hand-written migration files should be rare and only used when Prisma cannot express required change cleanly
- If a schema change updates generated Prisma types, regenerate client before concluding type errors are real
- Quick examples:
  - create migration: `make db-migrate uk MIGRATION_NAME=menu_item_fulfillment_flags`
  - apply existing migrations to second DB: `make db-migrate-deploy in`
  - staging example: `make db-migrate uk staging MIGRATION_NAME=menu_item_fulfillment_flags` then `make db-migrate-deploy in staging`

## API Notes

- `apps/api/src/app.ts` owns Express middleware and route composition only
- `apps/api/src/server.ts` and `apps/api/src/bootstrap/*` own startup, dependency verification, and shutdown
- In `apps/api`, keep Prisma access in services, not controllers
- Reuse the request pipeline already in place: request logger -> CORS/JSON -> request context -> route auth/validation -> controller -> service
- Reuse `req.context` for market-aware behavior and `req.requestLogger` for request-scoped logs
