# Agents Guide

Short contributor and AI cheat sheet for this repo.

## Read Order

- `README.md` for setup and commands
- `docs/README.md` for canonical docs
- `docs/module-resolution.md` for import rules
- `docs/frontend.md` before changing `apps/web`
- `docs/backend.md` before changing `apps/api`
- `docs/media-mgmt-implementation.md` before changing media upload/storage behavior
- `docs/soft-delete-plan.md` before changing deletes, Prisma models with `deletedAt`, or retention/erasure behavior
- `docs/not/infra.md` before changing `infra/` or `env/`

## Workspace

```text
apps/web          Next.js app
apps/api          Express API
packages/shared   shared DTOs, types, Zod schemas
packages/config   env parsing and runtime config
packages/db       Prisma schema, client, migrations, seed
```

## Hard Rules

- Run `pnpm exec turbo typecheck` or relevant package typecheck before done
- Internal packages export raw `.ts` source with `moduleResolution: "Bundler"`
- Use extensionless relative imports; never add `.js` in source-exported packages
- Import workspace packages by name, never by relative path across package boundaries
- Do not create `dist/` output for `@repo/shared`, `@repo/config`, or `@repo/db`
- API payloads use camelCase and the `{ data }` / `{ error }` envelope from `@repo/shared`
- Money stays in minor units (`priceMinor`); use `formatMoney()` in web UI
- Auth lives in `apps/web`; authorization lives in `apps/api` plus DB
- Do not expose raw Prisma models from API responses
- Media uses direct-to-S3 presigned uploads, persisted CDN URLs, and signed CloudFront URLs for private reads; see `docs/media-mgmt-implementation.md`
- Soft-delete policy lives in `docs/soft-delete-plan.md`; use `@repo/db`'s extended Prisma client and `$unfiltered` only for intentional admin/reporting/retention paths
- Web design tokens and role themes live in `apps/web/app/globals.css`

## Prisma Workflow

- Prisma schema lives under `packages/db/prisma/schema/`
- Always use repo `make` targets, not ad hoc Prisma commands
- Generate client: `make db-generate <market> [stage]`
- Create migration once on canonical DB: `make db-migrate uk [stage] MIGRATION_NAME=<name>`
- Apply existing migration to second DB: `make db-migrate-deploy in [stage]`
- Seed when needed: `make db-seed <market> [stage]`
- If Prisma types changed, regenerate client before debugging TS errors

## API Notes

- `apps/api/src/app.ts` owns global middleware only
- `apps/api/src/routes.ts` owns module mount points
- `apps/api/src/docs/swagger.ts` owns dev-only Swagger/OpenAPI setup and shared doc components
- `apps/api/src/server.ts` and `apps/api/src/bootstrap/*` own startup and shutdown
- Keep Prisma access in services, not controllers
- Do not add hard deletes for soft-deletable models or delete APIs for immutable Tier-A models; see `docs/soft-delete-plan.md`
- Use `req.context` for market-aware behavior and `req.requestLogger` for request-scoped logs
- Keep route OpenAPI JSDoc concise; move shared doc shapes to `src/docs/swagger.ts`

## Repo-Local Skills

- Canonical repo-local skills live in `.agents/skills/`
- Compatible agents such as Cursor can load `.agents/skills/` directly
- Claude mirrors live in `.claude/skills/` and can be refreshed with `pnpm skills:sync`
- `api-module-writer` for normal `apps/api` endpoint and module work
- `api-test-writer` for Vitest and Supertest coverage in `apps/api`
- `frontend-component-writer` for normal `apps/web` implementation
- `frontend-design` for design-sensitive UI work
- `shadcn` for `components/ui` and primitive work
- `api-integration` for `apps/web` <-> `apps/api` wiring and shared contracts
- `market-aware-prisma-change` for Prisma schema and migration changes in the dual-market setup
- `prisma-cli` for repo-local Prisma CLI workflow mapped from Prisma's official skill
