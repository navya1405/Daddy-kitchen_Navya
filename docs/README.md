# Docs

Keep docs lean. One fact, one home.

## Canonical Docs

- `../README.md` - repo setup and common commands
- `../AGENTS.md` - short contributor and AI cheat sheet
- `../CLAUDE.md` - short Claude pointer
- `module-resolution.md` - import and package rules
- `frontend.md` - `apps/web` invariants and key paths
- `backend.md` - `apps/api` invariants and key paths
- `media-mgmt-implementation.md` - implemented media storage, API, and frontend upload behavior
- `payment-reconciliation.md` - Stripe pending-payment reconciliation safety net in `apps/api`
- `soft-delete-plan.md` - implemented soft-delete, retention, erasure, and audit policy
- `aws-bootstrap-deployment-plan.md` - fresh AWS account setup and two-market EC2 deployment runbook
- `uk-release-deploy-runbook.md` - repeated UK image rebuild, ECR push, EC2 pull/restart, and smoke-check flow
- `india-release-deploy-runbook.md` - repeated India image rebuild, ECR push, EC2 pull/restart, and smoke-check flow
- `aws-phase-2-media-infrastructure-plan.md` - completed production S3 and CloudFront media infrastructure record
- `order-operations-core-plan.md` - phase 1 KDS, counter, and delivery-handoff backend API plan
- `public-homepage-performance-plan.md` - current diagnosis and fix plan for slow public homepage/catalogue loads
- `location-serviceability-implementation-plan.md` - planned GPS, map-pin, postal-code, and delivery-zone serviceability rollout
- `payment-method-policy-plan.md` - planned outlet-level payment method toggles and checkout/API enforcement
- Backend docs include dev-only Swagger/OpenAPI notes for `apps/api`
- `./not/infra.md` - deployment, Docker, env strategy, and operational scripts

## Rules

- Prefer short invariant-focused docs over long tutorials
- Do not repeat the same rule in multiple files unless the duplicate is just a pointer
- Update the nearest canonical doc when behavior changes
- `docs/not/` is reference material, not current source of truth

## Repo-Local Skills

- `api-module-writer` - standard `apps/api` route, controller, service, and schema work
- `api-test-writer` - Vitest and Supertest coverage for `apps/api`
- `frontend-component-writer` - standard `apps/web` implementation work
- `frontend-design` - distinctive or design-sensitive UI work
- `shadcn` - primitives and `apps/web/components/ui` work
- `api-integration` - frontend-to-backend wiring across `apps/web`, `apps/api`, and `@repo/shared`
- `market-aware-prisma-change` - Prisma schema and migration work in the repo's UK/IN setup
- `prisma-cli` - Prisma CLI reference for this repo, mapped onto `make` targets

Canonical project skills live in `.agents/skills/`.

Compatible agents such as Cursor can discover those skills directly. `.claude/skills/` is a generated compatibility mirror refreshed with `pnpm skills:sync`.
