# Repo Cleanup Plan

## Goal

Stabilize this monorepo quickly so it can be pushed and used by frontend developers immediately.

This cleanup is not a rewrite. The goal is to keep the current monorepo shape, keep the important runtime and deployment decisions, remove prototype noise, and reduce `web` and `api` to team-ready shells.

## Core Decision

Build on top of this repository.

Do not start fresh.

The repo already has the right platform shape:

- monorepo with `apps/` and `packages/`
- shared config and market resolution
- Prisma package and migrations
- `web` and `api` apps
- UK and India environment split
- deployment and smoke-test scripts

The cleanup should preserve that shape and make it easier for others to work in parallel.

## Constraints

- push the repo fast so frontend work can start
- keep real env files locally for now
- keep `dist/` and `.turbo/` locally if needed, but ignore them in git
- remove nested repo state like `apps/web/.git`
- keep the remaining functionality stable after cleanup
- do not spend time polishing full API integrations yet

## What Must Stay

- root monorepo structure
- `apps/web`, `apps/api`
- `packages/config`, `packages/shared`, `packages/db`
- Prisma schema, migrations, and seed flow
- market-aware config and host-based market resolution
- dual-country env and deployment setup
- seeded login identities and role model
- health checks and basic app boot flow

## What Can Be Reduced

- large prototype customer ordering UI
- large prototype admin UI
- large prototype KDS UI
- non-essential frontend state and screen logic
- non-essential API route complexity that is not needed to support login shells

## 3-Phase Plan

## Phase 1 - Repo Hygiene And Boundary Cleanup

### Objective

Make the repository safe to push, easy to clone, and predictable for other developers.

### Changes

- remove the nested git repo at `apps/web/.git`
- confirm root `.gitignore` covers:
  - `node_modules/`
  - `.turbo/`
  - `dist/`
  - `.next/`
  - Prisma generated output
  - local env files
  - secret files and secret directories
- keep only `env/*.example` files tracked in git
- keep real env files locally, not committed
- review docs and remove or clearly mark old reference documents that are no longer active
- make sure root README and basic setup commands still describe the repo correctly after cleanup

### Keep As-Is

- `Makefile`
- `turbo.json`
- workspace package layout
- deployment scripts under `infra/`
- current env file naming pattern

### Done Criteria

- no nested git repositories remain
- repo can be initialized and pushed cleanly from the root
- ignored local/build/generated files are not staged accidentally
- setup instructions still point people to the correct commands

## Phase 2 - Frontend Cleanup To Login Shells

### Objective

Reduce `apps/web` from a heavy prototype UI to a clean frontend starting point with access-level shells.

### Target Outcome

Frontend developers should be able to clone the repo, run the app, log in with seeded credentials, and start building screens inside the correct route areas immediately.

### Keep

- Next.js app structure
- route grouping for public, admin, and KDS areas
- runtime market resolution in web
- shared UI primitives that are still useful
- basic health route
- login entry points for each access level

### Remove Or Simplify

- large prototype customer ordering flows
- prototype branch/menu/cart/checkout screens
- large prototype admin dashboard screens
- large prototype KDS queue screens
- complex client-side state that only exists to support prototype flows

### Replace With

- public shell page
- admin login page
- admin shell page after login
- KDS login page
- KDS shell page after login
- simple role-aware placeholders for future screens

### Functional Minimum To Preserve

- app boots correctly for UK and IN environments
- market context is still resolved from host/runtime config
- seeded login identities still work
- role-based entry into the right shell still works
- frontend route structure remains stable for the team

### Done Criteria

- `apps/web` is much smaller and easier to understand
- there is a clear login shell for each access level
- frontend team has stable route areas to start implementing screens
- no removed prototype UI is required for app boot or auth flow

## Phase 3 - Backend Cleanup To Auth And Platform Shells

### Objective

Reduce `apps/api` to the minimum stable backend needed to support login shells and preserve the repo's platform contracts.

### Keep

- app bootstrap and middleware structure
- request context and market resolution
- shared config usage
- health endpoint
- seeded auth flow for staff users
- role and branch-scope guards
- Prisma integration

### Reduce Or Remove

- public order creation logic that frontend does not need right now
- menu CRUD complexity not needed for shell-level work
- KDS queue workflow complexity not needed for shell-level work
- prototype-only endpoints that are not helping frontend start

### Replace With Minimal Stable Endpoints

- `GET /health`
- `POST /admin/auth/login`
- `GET /admin/me`
- optional lightweight shell endpoints for:
  - accessible branches for current user
  - current market/runtime snapshot
  - KDS session login if KDS shell needs it immediately

### Functional Minimum To Preserve

- API boots correctly in both market environments
- request market context remains correct
- seeded super admin and branch admin login still works
- auth guards and branch scoping stay intact
- API surface is simpler, but not broken for the remaining shell flows

### Done Criteria

- `apps/api` is easier to read and maintain
- backend still supports login and role-based shell access
- unnecessary prototype route complexity is removed or deferred
- the platform base is still ready for later feature work

## Recommended Execution Order

1. finish Phase 1 first so the repo is safe to push
2. clean `apps/web` next so frontend developers are unblocked quickly
3. clean `apps/api` last so it matches the reduced frontend shell scope

## Explicit Non-Goals For This Cleanup

- full payment integration
- final customer ordering flow
- final admin operations flow
- final KDS workflow
- auth hardening beyond what is needed for seeded demo access
- deep refactors in shared packages unless they block the cleanup

## Final Definition Of Ready

This cleanup is complete when all of the following are true:

- the monorepo is clean enough to push from the root
- frontend developers can start in this repo without needing repo surgery first
- `web` exposes clear login and shell entry points
- `api` exposes only the minimal stable auth and shell-support endpoints
- the important platform decisions remain intact for later implementation
