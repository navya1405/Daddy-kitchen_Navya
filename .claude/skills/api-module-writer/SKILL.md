---
name: api-module-writer
description: Write or refactor feature modules in `apps/api` for this repo's Express backend. Use this skill whenever the task involves adding or changing route files, controllers, services, request schemas, authz guards, module mount points, or shared API response behavior in `apps/api`, especially for new endpoints or module-level refactors.
---

Use this skill for normal backend feature work in `apps/api`.

## Repo context

- Backend guide: `docs/backend.md`
- Media management guide: `docs/media-mgmt-implementation.md`
- Docs index: `docs/README.md`
- Soft-delete lifecycle: `docs/soft-delete-plan.md`
- Global app composition: `apps/api/src/app.ts`
- API mount points: `apps/api/src/routes.ts`
- Validation middleware: `apps/api/src/middleware/validate.ts`
- Request helpers: `apps/api/src/lib/request.ts`
- Response helper: `apps/api/src/lib/response.ts`
- Error normalization: `apps/api/src/middleware/error-handler.ts`
- Swagger/OpenAPI setup: `apps/api/src/docs/swagger.ts`
- Shared DTOs and envelopes: `packages/shared/src/index.ts`

## What this skill should optimize for

- small, module-scoped changes that match the current API shape
- thin controllers and service-owned business logic
- consistent authz, validation, and response envelopes
- market-aware behavior through `req.context`
- minimal drift from existing route and test patterns

## Workflow

1. Read `docs/backend.md` and a nearby module before changing structure.
2. Keep feature code under `apps/api/src/modules/<feature>/`.
3. Put top-level URL prefixes in `apps/api/src/routes.ts`, not in module route paths.
4. Apply authz at the router level when the whole module shares the same guard.
5. Define request contracts in `*.schemas.ts` and use `validate(...)` in the route file.
6. Keep route-level OpenAPI JSDoc in sync when adding or changing endpoints; prefer short summaries plus shared `$ref`s from `src/docs/swagger.ts`.
7. Keep controllers thin:
   - read market with `readRequestMarket(req)`
   - read auth with `requireAuthorization(req)` when needed
   - read parsed inputs with `requireValidatedBody`, `requireValidatedParams`, or `requireValidatedQuery`
   - return through `sendSuccess(...)`
8. Keep Prisma access in services, not controllers.
9. Return DTOs or response-shaped objects, not raw Prisma models.
10. Throw `AppError` subclasses for expected failures instead of building ad hoc error responses.
11. Read `docs/soft-delete-plan.md` before adding delete behavior, `$unfiltered`, raw SQL over soft-deletable models, retention, or account-erasure changes.
12. Read `docs/media-mgmt-implementation.md` before changing media upload, storage keys, S3/CloudFront behavior, media DTOs, or media delete semantics.
13. If the endpoint changes shared contracts or web wiring, pair this skill with `api-integration`.
14. If the module also needs tests, pair this skill with `api-test-writer`.
15. If the work also changes Prisma schema or migrations, pair this skill with `market-aware-prisma-change` and `prisma-cli`.

## Local implementation rules

- API payloads use camelCase.
- Success responses use the shared `{ data }` envelope.
- Errors go through the global error pipeline and shared `{ error }` envelope.
- Health routes stay flat under `API_BASE_PATH`.
- Swagger UI is dev-only under `{API_BASE_PATH}/docs`; raw spec is `{API_BASE_PATH}/openapi.json`.
- Use the extended `prisma` from `@repo/db`; `$unfiltered` is only for intentional admin/reporting/retention paths.
- Use `req.requestLogger` for request-scoped logging when extra logs are needed.
- Prefer extensionless relative imports and workspace package imports by name.
- Media endpoints must keep the API out of the file byte path: issue presigned S3 upload URLs, persist CDN URLs, and use signed CloudFront URLs for private reads.
- Media object keys must stay market-prefixed and public/private tier-prefixed.

## Verification

Prefer these checks after meaningful backend work:

```bash
pnpm --filter @repo/api test
pnpm --filter @repo/api typecheck
```
