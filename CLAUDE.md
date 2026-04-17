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
  `@repo/shared`.
- Prisma lives in `packages/db`. Do not expose raw Prisma models in API
  responses.
- Auth (better-auth) lives in `apps/web`. Authorization lives in
  `apps/api` + DB.

## Frontend Quick Pointers

- Cart state: `apps/web/stores/cart.ts` is the **single source of truth**.
  Do not reintroduce a CartProvider or a parallel store.
- Auth gate: `apps/web/middleware.ts` (optimistic) + server-side
  `auth.api.getSession()` in each protected page (authoritative).
- Client session hook: `apps/web/hooks/use-auth.ts`.
- Design tokens: `apps/web/app/globals.css`. Never hardcode hex values.
- shadcn primitives: add via the `shadcn` skill. Do not hand-roll.
- Novel visual surfaces: invoke the `frontend-design` skill.

When a pattern is unclear, consult `docs/frontend.md` recipes before
inventing a new convention.
