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
- `apps/api/src/modules/admin/banner/banner.routes.ts` - admin banner CRUD routes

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
8. `config.apiBasePath` -> `apiRateLimiter` -> `apiRouter`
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
- Use `req.context` for market-aware behavior.
- Use `req.requestLogger` for request-scoped logging.
- Read validated inputs through helpers in `apps/api/src/lib/request.ts`.
- Prefer repo-local skills over generic Express playbooks when working on repeated backend workflows.
- Media uploads go direct from admin UI to object storage. API issues presigned URLs, confirms uploads, and records metadata. API does not proxy file bytes.

## Auth And Responses

- Main auth lives in `apps/web`; `apps/api` reads the session and enforces authorization.
- Use `attachAuthorizationContext` plus the `require*Access` middleware helpers for protected routes.
- Success responses use the shared `{ data }` envelope via `sendSuccess()`.
- Errors use the shared `{ error }` envelope through `AppError` subclasses and the global error handler.

## Health And Operations

- Startup verifies required dependencies before listening.
- Shutdown marks the server as stopping, closes HTTP traffic, and disconnects Prisma.
- `/livez` is liveness.
- `/readyz` returns `503` when required dependencies are not ready or the server is stopping.
- `/health` is operator-facing status output.
- Rate limiting is global under `API_BASE_PATH`: 15 minutes / 300 requests, with `/livez`, `/readyz`, and `/health` skipped.
- API startup also runs stale media cleanup for unconfirmed uploads older than 24 hours when media storage is configured.

## Verification

Prefer these checks after meaningful backend changes:

```bash
pnpm --filter @repo/api test
pnpm --filter @repo/api typecheck
```
