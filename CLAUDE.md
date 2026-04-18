# Claude Guide

Claude Code (and other AI assistants) should read the following before
making changes.

## Start Here

- `AGENTS.md` — short contributor cheatsheet: module resolution rules,
  workspace structure, code conventions, API notes.
- `docs/frontend.md` — authoritative guide for `apps/web`. Read before
  touching Next.js routes, components, auth, data fetching, or state.
- `docs/backend.md` — authoritative guide for `apps/api`.
- `docs/architecture.md` — cross-cutting conventions.
- `docs/module-resolution.md` — import rules for the monorepo.

## Hard Rules

- Run `pnpm --filter @repo/web typecheck` (or `turbo typecheck`) before
  declaring a change done. Zero errors.
- Use extensionless relative imports. Never add `.js`.
- Money is always in minor units (`priceMinor`). Format with
  `formatMoney()`.
- API responses use the `{ data }` / `{ error }` envelope from
  `@repo/shared`. camelCase in all API payloads.
- Prisma lives in `packages/db`. Do not expose raw Prisma models in API
  responses.
- Auth (better-auth) lives in `apps/web`. Authorization lives in
  `apps/api` + DB.
- Do not add `.js` extensions to imports in source-exported packages.
- Do not create `dist/` output for `@repo/shared`, `@repo/config`, or
  `@repo/db`.
- Do not remove `transpilePackages` from `apps/web/next.config.ts`.

## Frontend Quick Pointers

- Cart state: `apps/web/stores/cart.ts` is the **single source of truth**.
  Do not reintroduce a CartProvider or a parallel store.
- Auth gate: `apps/web/middleware.ts` (optimistic) + server-side
  `auth.api.getSession()` in each protected page (authoritative).
- Client session hook: `apps/web/hooks/use-auth.ts`.
- Design tokens: `apps/web/app/globals.css`. Never hardcode hex values.
- Role-scoped themes: `[data-role="<role>"]` blocks in `globals.css` +
  a per-role `layout.tsx` wrapper. See `docs/frontend.md` §4.1.
- shadcn primitives: add via the `shadcn` skill. Do not hand-roll.
- Novel visual surfaces: invoke the `frontend-design` skill.

When a pattern is unclear, consult `docs/frontend.md` recipes before
inventing a new convention.

## Prisma Workflow

- Schema lives under `packages/db/prisma/schema/`
- Always use repo `make` targets — do not run ad hoc Prisma commands.
- `make db-generate <market> [stage]` — regenerate Prisma client.
- `make db-migrate <market> [stage] MIGRATION_NAME=<name>` — create +
  apply migration on canonical DB (use on one DB only).
- `make db-migrate-deploy <market> [stage]` — apply existing migrations
  to other market DB(s).
- `make db-push <market> [stage]` — temporary schema sync only, not for
  tracked changes.
- `make db-seed <market> [stage]` / `make db-studio <market> [stage]`

Preferred flow for schema changes:
1. Edit files in `packages/db/prisma/schema/`
2. `make db-generate uk`
3. `make db-migrate uk MIGRATION_NAME=<name>`
4. `make db-migrate-deploy in`
5. `make db-seed uk` / `make db-seed in` if seed data changed
6. `make typecheck`

## API Notes

- `apps/api/src/app.ts` owns Express middleware and route composition only.
- `apps/api/src/server.ts` and `apps/api/src/bootstrap/*` own startup,
  dependency verification, and shutdown.
- Keep Prisma access in services, not controllers.
- Request pipeline: request logger → CORS/JSON → request context →
  route auth/validation → controller → service.
- Use `req.context` for market-aware behavior; `req.requestLogger` for
  request-scoped logs.
