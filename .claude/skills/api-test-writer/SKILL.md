---
name: api-test-writer
description: Write or update `apps/api` tests using Vitest and Supertest for this repo's Express backend. Use this skill whenever the task involves adding endpoint coverage, authz tests, validation tests, error-handler coverage, startup or health checks, or regression tests for middleware and API response envelopes.
---

Use this skill for backend test work in `apps/api`.

## Repo context

- Backend guide: `docs/backend.md`
- Media management guide: `docs/media-mgmt-implementation.md`
- Docs index: `docs/README.md`
- Soft-delete lifecycle: `docs/soft-delete-plan.md`
- Existing tests: `apps/api/src/test/*.test.ts`
- App factory: `apps/api/src/app.ts`
- Shared response envelopes: `packages/shared/src/index.ts`
- Test fixtures: `apps/api/src/test/fixtures.ts`

## What this skill should optimize for

- route and middleware behavior over implementation details
- descriptive tests that pin business-relevant regressions
- full envelope assertions, not only status checks
- minimal mocking with boundaries mocked at the right layer

## Workflow

1. Read the route file, controller, schemas, and the nearest existing test file first.
2. Prefer adding to the existing module test file in `apps/api/src/test/` instead of creating a parallel pattern.
3. Use `request(createApp())` for HTTP-level assertions.
4. Mock service boundaries or authorization loading when the test is about route behavior rather than service internals.
5. Cover the important cases for the endpoint or middleware:
   - happy path
   - auth failures (`401` / `403`) when protected
   - validation failures (`422`) for parsed inputs
   - error envelope behavior when relevant
   - market/header handling when the endpoint is market-aware
6. Assert the shared response shape explicitly:
   - success -> `{ data: ... }`
   - error -> `error.code`, `error.message`, and `error.details` when relevant
7. For validation failures, assert the service function was not called.
8. Name tests by behavior, not by implementation step counts.
9. Keep fixtures small and focused; avoid giant opaque payloads.
10. For delete-related behavior, cover the relevant soft-delete policy: Tier-A delete absence, active-row filtering, `$unfiltered` escape hatches, retention, anonymization, or audit rows.
11. For media behavior, cover storage-unconfigured errors, MIME/size validation, market scoping, entity authorization, delete-by-url, and private download signing failures where relevant.
12. If the endpoint is being written at the same time, pair this skill with `api-module-writer`.
13. When route paths, params, or request bodies change, check whether route-level OpenAPI JSDoc should change too.

## Local testing rules

- Prefer stable assertions over snapshots for API payloads.
- Assert status first, then payload shape.
- Prefer representative DTO assertions over checking every unrelated field.
- Mock only what the test actually needs.
- Keep one regression bug per test when pinning a fix.

## Verification

Prefer these checks after meaningful test work:

```bash
pnpm --filter @repo/api test
pnpm --filter @repo/api typecheck
```
