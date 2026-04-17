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

## Before Making Changes

- Run `turbo typecheck` to verify — must pass with zero errors
- Do not add `.js` extensions to imports in source-exported packages
- Do not create `dist/` output for `@repo/shared`, `@repo/config`, or `@repo/db`
- Do not remove `transpilePackages` from `apps/web/next.config.ts`

## API Notes

- `apps/api/src/app.ts` owns Express middleware and route composition only
- `apps/api/src/server.ts` and `apps/api/src/bootstrap/*` own startup, dependency verification, and shutdown
- In `apps/api`, keep Prisma access in services, not controllers
- Reuse the request pipeline already in place: request logger -> CORS/JSON -> request context -> route auth/validation -> controller -> service
- Reuse `req.context` for market-aware behavior and `req.requestLogger` for request-scoped logs
