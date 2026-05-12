---
name: api-integration
description: Integrate backend APIs into this repo's Next.js frontend using the existing architecture. Use this skill whenever the task involves wiring frontend code in `apps/web` to endpoints in `apps/api`, finding the correct route, schema, DTO, or response shape in `@repo/shared`, and choosing the right integration path through server fetch helpers, service modules, and TanStack Query.
---

Use this skill for frontend-to-backend integration work.

## Repo context

- Frontend integration guide: `docs/frontend.md`
- Backend structure: `docs/backend.md`
- Media management guide: `docs/media-mgmt-implementation.md`
- Docs index: `docs/README.md`
- Shared contracts: `packages/shared/src/index.ts` and `packages/shared/src/schemas/**`
- API modules: `apps/api/src/modules/**`
- Web server helpers: `apps/web/lib/public-api.ts`, `apps/web/lib/protected-api.ts`
- Web client API wrapper: `apps/web/lib/api/client.ts`
- Existing service example: `apps/web/services/superadmin/outlets.service.ts`
- Existing query hook examples: `apps/web/hooks/superadmin/outlets/*`

## Integration goals

- use the contract that already exists instead of guessing shapes
- pick the correct data-fetching layer for where the code runs
- keep server concerns on the server and interactive fetching in React Query
- preserve the repo's `{ data }` / `{ error }` response envelope expectations
- keep integration code easy to find and consistent with existing patterns

Pairing guidance:

- use `api-module-writer` when integration also needs new or changed backend routes, controllers, services, or schemas
- use `api-test-writer` when the backend or shared contract change also needs new API tests
- use `market-aware-prisma-change` when the integration depends on Prisma schema changes
- use `prisma-cli` when Prisma command semantics or migration workflow details are the blocker
- use `frontend-component-writer` when integration also needs normal UI work
- use `frontend-design` when the UI surface is visually novel
- use `shadcn` when the change needs new or updated primitives

## Where to look first

When integrating an endpoint, inspect these in order:

1. `apps/api/src/modules/<feature>/*.routes.ts` for path and method.
   - route files also carry compact OpenAPI JSDoc, which can be a quick cross-check for params and body shape
2. `apps/api/src/modules/<feature>/*.schemas.ts` for request validation.
3. `packages/shared/src/index.ts` and `packages/shared/src/schemas/**` for exported DTOs and Zod schemas.
4. `apps/web/lib/public-api.ts` or `apps/web/lib/protected-api.ts` for server-side integration paths.
5. `apps/web/services/**` and `apps/web/hooks/**` for existing client-side service and React Query patterns.

## Choose the right integration layer

### Server component or server page

Prefer server-side fetching.

- Public data: use or extend `apps/web/lib/public-api.ts`
- Protected data: use `fetchAuthorizedApi({ path, schema })` from `apps/web/lib/protected-api.ts`

Use this when the page can fetch during render and does not need client-side live updates.

### Client component with interactive fetching or mutations

Use the existing client stack:

1. Add or reuse typed DTO/input types from `@repo/shared`
2. Add a small service module under `apps/web/services/<feature>/...`
3. Use `apiClient` from `apps/web/lib/api/client.ts`
4. Wrap reads and writes in `useQuery` / `useMutation`
5. Invalidate query keys on mutation success

Follow the superadmin example already in the repo.

## Response and schema rules

- API success payloads are wrapped as `{ data }`.
- API errors are wrapped as `{ error: { code, message } }`.
- Do not assume raw arrays or raw objects at the top level if the backend route uses the shared response helper.
- Prefer exported Zod schemas from `@repo/shared` for runtime validation at the boundary.
- If a needed response schema does not exist yet, add it in `@repo/shared` before wiring the frontend.

## Local architecture rules

- Prefer server helpers for server components because they keep cookies and runtime config on the server.
- Use `fetchAuthorizedApi()` for protected GET-style server fetches so auth and envelope handling stay consistent.
- Use React Query for client-side server state; do not mirror API data into Zustand.
- Co-locate query hooks with the feature, or put them in a shared query area only if multiple features truly need them.
- Keep page components thin: fetch, branch on auth/error states, then render feature components.
- Keep services focused on transport and return typed `data` payloads, not axios response objects.

## Auth and market awareness

- Protected server pages should still verify session with `auth.api.getSession({ headers })` when required.
- `fetchAuthorizedApi()` already forwards cookies and `x-dk-market`.
- Do not hardcode market assumptions; use runtime helpers and the existing request flow.

## Common implementation patterns

### Protected server page

- get request headers
- verify session if the route requires it
- call `fetchAuthorizedApi({ path, schema })`
- branch on `status`
- render the page or redirect

### Client CRUD flow

- put raw HTTP calls in `apps/web/services/<feature>/...`
- use shared input/output types from `@repo/shared`
- expose `useX()` query hooks and `useCreateX()` / `useUpdateX()` mutations
- invalidate the relevant query key on success

### Admin media flow

- reuse `apps/web/services/admin/media.service.ts` and `apps/web/hooks/admin/media/*`
- for public image fields, call `useMediaUpload(target, market)` with the owning entity id
- persist the confirmed asset's `cdnUrl` on the entity, not the S3 upload URL
- when replacing or removing a persisted CDN URL, call delete-by-url so storage metadata does not leak
- use `useAdminMediaDownload(market)` only for private assets; public assets render directly from CDN URLs

## Avoid

- raw ad hoc `fetch()` calls from random client components
- duplicating endpoint paths in many places
- guessing DTO shapes instead of reading `@repo/shared`
- keeping axios response objects in UI code
- storing API data in Zustand when React Query already owns it
- bypassing Zod validation when a schema already exists
- uploading files through random API multipart endpoints when the media module already owns direct-to-S3 upload

## Verification

Prefer these checks after meaningful integration work:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
pnpm --filter @repo/api typecheck
```

If you add a new shared schema or DTO, make sure it is exported from `packages/shared/src/index.ts` so both apps consume the same contract.
