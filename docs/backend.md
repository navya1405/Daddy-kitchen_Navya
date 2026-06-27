# Backend Guide

Read this before changing `apps/api`.

## Purpose

This doc keeps only the backend rules that define the current API shape and request flow.

## Key Files

- `apps/api/src/app.ts` - global Express middleware composition
- `apps/api/src/routes.ts` - top-level route mounts under the API base path
- `apps/api/src/docs/swagger.ts` - dev-only OpenAPI spec and Swagger UI setup
- `apps/api/src/server.ts` - app startup entrypoint
- `apps/api/src/bootstrap/start.ts` - dependency verification and HTTP server startup
- `apps/api/src/bootstrap/shutdown.ts` - graceful shutdown
- `apps/api/src/bootstrap/dependencies.ts` - dependency state and DB probes
- `apps/api/src/lib/s3.ts` - S3 client helpers for presigned media upload and download URLs
- `apps/api/src/middleware/request-logger.ts` - request id and structured request logs
- `apps/api/src/middleware/request-context.ts` - market/runtime context on `req.context`
- `apps/api/src/middleware/rate-limit.ts` - base-path rate limiter
- `apps/api/src/middleware/validate.ts` - Zod request validation
- `apps/api/src/middleware/error-handler.ts` - API error normalization
- `apps/api/src/modules/admin/media/media.routes.ts` - admin media upload, confirm, delete, download routes
- `apps/api/src/modules/admin/media/media-cleanup.ts` - startup cleanup for stale unconfirmed media
- `apps/api/src/modules/admin/banner/banner.routes.ts` - admin banner CRUD routes
- `apps/api/src/modules/retention/soft-delete-retention.ts` - soft-delete retention, purge, and account erasure support
- `packages/db/src/extensions/soft-delete.ts` - extended Prisma client for soft-delete scoping and audit hooks

## Recommended Skills

- `api-module-writer` for standard route, controller, service, and schema work in `apps/api`
- `api-test-writer` for Vitest and Supertest coverage in `apps/api`
- `market-aware-prisma-change` for Prisma schema and migration changes in the repo's dual-market setup
- `prisma-cli` for Prisma command semantics and the repo's `make`-based Prisma workflow
- `api-integration` when backend route, DTO, or schema changes also need `apps/web` wiring
- `frontend-component-writer` when the backend change includes normal admin or superadmin UI updates
- `frontend-design` when the backend change includes a design-sensitive UI surface
- `shadcn` when the related UI work needs primitive updates in `apps/web/components/ui`

## Request Pipeline

`apps/api/src/app.ts` wires middleware in this order:

1. `requestLoggerMiddleware`
2. `cors(...)`
3. `helmet()`
4. `express.urlencoded(...)`
5. `express.json()`
6. `requestContextMiddleware`
7. `config.apiBasePath` -> dev-only Swagger docs router
8. `config.apiBasePath` -> `attachAuthorizationContext` -> `apiRateLimiter` -> `apiRouter`
9. `notFoundHandler`
10. `errorHandler`

Webhook routes that need raw-body signature verification should mount before `express.json()`.

## Routing

- `src/app.ts` owns global middleware only.
- `src/routes.ts` owns mount points.
- Dev-only Swagger UI lives at `GET {API_BASE_PATH}/docs` and raw spec at `GET {API_BASE_PATH}/openapi.json`.
- Feature route files define paths relative to their mount point.
- Health routes are mounted at the root of `API_BASE_PATH`, so `/livez`, `/readyz`, and `/health` stay flat.
- Keep route-level OpenAPI JSDoc concise and move shared request or response shapes into `src/docs/swagger.ts`.

Current top-level mounts:

- `/` -> health
- `/account` -> account module
- `/admin` -> admin module
- `/superadmin` -> superadmin module
- `/example` -> example module

Admin submodules currently include:

- catalog management under `/admin`
- banner management under `/admin/banners`
- media management under `/admin/media`

## Service Boundaries

- Routes apply auth and validation.
- Routes also own concise OpenAPI JSDoc for their endpoint summaries, params, and request-body references.
- Controllers are thin HTTP adapters.
- Prisma access stays in services, not controllers.
- Soft-delete behavior is centralized in `@repo/db`; read `soft-delete-plan.md` before adding deletes, `$unfiltered` reads, raw SQL over soft-deletable models, or retention/erasure changes.
- Use `req.context` for market-aware behavior.
- Use `req.requestLogger` for request-scoped logging.
- Read validated inputs through helpers in `apps/api/src/lib/request.ts`.
- Prefer repo-local skills over generic Express playbooks when working on repeated backend workflows.
- Media uploads go direct from admin UI to object storage. API issues presigned URLs, confirms uploads, and records metadata. API does not proxy file bytes.
- Media API behavior and storage conventions live in `docs/media-mgmt-implementation.md`.

## Media Management

- Media routes are mounted under `/admin/media`.
- `POST /admin/media/presigned-upload` creates a pending `MediaAsset` and returns a 5-minute S3 presigned `PUT` URL plus a CDN URL.
- `POST /admin/media/confirm` verifies the S3 object with `HeadObject`, revalidates MIME/size, and marks the asset uploaded.
- `DELETE /admin/media/:id` deletes by media asset id.
- `DELETE /admin/media/by-url` deletes by persisted CDN URL for forms that only store the entity image URL.
- `GET /admin/media/download` returns 60-second signed CloudFront URLs for private assets only.
- Public media targets require an authorized `entityId`; private targets use a UTC date key segment.
- Keep media access market-aware through `req.context`; never expose raw S3 URLs in API responses intended for persisted app data.

## Public Cache Revalidation

- Admin mutations that change public-facing content must bust the web app's cached data so changes show up without waiting for the time-based window.
- Mount `revalidatePublicCacheOnMutation(tags)` (`apps/api/src/middleware/revalidate-public.ts`) at the top of the relevant admin sub-router. It fires only on non-GET 2xx responses and is fire-and-forget, so it never blocks or fails the request.
- Tag families: `public-catalog` (catalog + banners), `public-preorder` (preorder slots/templates). Catalog edits bust both because both public menus depend on them.
- The trigger POSTs to the market `publicUrl` + `/internal/revalidate` via `triggerPublicRevalidation` (`apps/api/src/lib/revalidate.ts`), authenticated with `REVALIDATE_SECRET`.

## Auth And Responses

- Main auth lives in `apps/web`; `apps/api` reads the session and enforces authorization.
- Use `attachAuthorizationContext` plus the `require*Access` middleware helpers for protected routes.
- `attachAuthorizationContext` also seeds Prisma audit context for soft-delete actor, market, and request id.
- Success responses use the shared `{ data }` envelope via `sendSuccess()`.
- Errors use the shared `{ error }` envelope through `AppError` subclasses and the global error handler.

## Health And Operations

- Startup verifies required dependencies before listening.
- Shutdown marks the server as stopping, closes HTTP traffic, and disconnects Prisma.
- `/livez` is liveness.
- `/readyz` returns `503` when required dependencies are not ready or the server is stopping.
- `/health` is operator-facing status output.
- Rate limiting is global under `API_BASE_PATH`: 15-minute tiered windows with `/livez`, `/readyz`, and `/health` skipped. Anonymous traffic gets 300 requests, signed-in users without active memberships get 600 requests, and users with active memberships get 3000 requests.
- API startup also runs stale media cleanup for unconfirmed uploads older than 24 hours when media storage is configured.
- API startup runs the soft-delete retention job outside tests; policy details live in `soft-delete-plan.md`.

## Verification

Prefer these checks after meaningful backend changes:

```bash
pnpm --filter @repo/api test
pnpm --filter @repo/api typecheck
```
