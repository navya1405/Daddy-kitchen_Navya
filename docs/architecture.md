# Architecture

## Purpose

This file is working architecture baseline for repository.

It exists to answer four things clearly:

- what system is
- where code belongs
- how new features should be built
- which conventions must stay consistent

If older note under `docs/not/` conflicts with this file, follow this file.

## Scope

This is not full product spec.

It documents:

- current repo shape
- locked technical decisions
- target implementation pattern going forward
- naming and API conventions

## System Shape

Daddy's Kitchen is multi-brand cloud kitchen platform for UK and India.

System is modular monorepo with:

- one main web app in `apps/web`
- one API app in `apps/api`
- shared packages for config, DB, and shared contracts
- separate UK and India deployments from same codebase

Phase 1 system surfaces:

- customer web app
- admin portal
- delivery staff access
- KDS interface
- backend API

KDS authentication is intentionally separate from main auth system.

## Core Decisions

- Monorepo: `pnpm` workspaces plus Turborepo
- Module strategy: source exports with `moduleResolution: "Bundler"` (see `docs/module-resolution.md`)
- Frontend: Next.js App Router in `apps/web`
- Backend: Express in `apps/api`
- Database: PostgreSQL plus Prisma
- Shared contracts: Zod schemas and shared types in `packages/shared`
- Market model: host/domain-based market resolution, not deep in-app market switching
- Deployment model: separate UK and India deployments from one shared codebase
- API style: modular monolith, not microservices
- Main auth direction: Better Auth in `apps/web`
- Authorization direction: backend plus DB enforce roles, outlet scope, and business permissions
- KDS auth: separate branch/device-style auth

## Repo Layout

```text
daddys-kitchen/
├── apps/
│   ├── api/            # Express API
│   └── web/            # Next.js app for customer/admin/auth entrypoint
├── packages/
│   ├── config/         # env parsing, market runtime resolution
│   ├── db/             # Prisma schema, migrations, seed, DB client
│   └── shared/         # shared Zod schemas, DTOs, constants, helpers
├── docs/               # tracked active docs
└── infra/              # deployment and environment assets
```

## Current State

Repo already has working baseline, but not all target architecture is implemented yet.

Current implemented foundation:

- host-aware runtime config in `packages/config`
- modular Prisma schema and seed data in `packages/db`
- tracked migration SQL currently sits under `packages/db/prisma/schema/migrations`
- Better Auth server and client setup in `apps/web`
- Better Auth routes mounted at `/api/auth/*`
- shared auth identity tables and business membership tables in PostgreSQL
- admin shell exists in `apps/web`
- public and KDS screens exist in `apps/web`
- `apps/api` now has health, protected auth routes, minimal admin route group, and real superadmin route group
- web-to-API protected auth calls are wired server-to-server from `apps/web`
- central axios client and React Query provider now exist in `apps/web`
- superadmin outlet management in web already uses services plus hooks/mutations pattern against real API routes
- Prisma schema now models organization, catalog, orders, preorder config, payments, refunds, promos, gift cards, customer/staff profiles, delivery, notifications, feedback, platform config, and audit concerns beyond initial baseline
- migration for expanded schema exists in `packages/db/prisma/schema/migrations/20260415170725_additional_models/`
- public and KDS data are currently mocked in `apps/web`

Current temporary frontend patterns still present:

- direct `fetch` calls still exist in protected page helpers such as `apps/web/lib/protected-api.ts`
- local component state is still common outside newer superadmin data flows
- cart state via React context plus `localStorage`
- custom KDS token handling
- shared contracts still only cover small part of new DB surface

These existing pieces can remain until replaced, but new work should follow target architecture in this file.

## Market and Runtime Model

Market is resolved at request boundary.

Rules:

- domain/host decides active market
- active market is `UK` or `IN`
- market-specific runtime values come from `packages/config`
- request handlers should consume normalized market context, not infer market ad hoc

Market-specific runtime values include:

- currency
- tax mode
- payment provider
- address code mode
- locale
- timezone
- public URLs/domains

Do not scatter market checks across unrelated frontend components or route handlers.

## Auth and Authorization

### Main Direction

Main auth system now lives in `apps/web` using Better Auth.

Current Better Auth responsibilities:

- sign in
- sign up
- password auth
- Google login and other social providers later
- session creation and lifecycle
- identity for customer, admin, and delivery staff users

KDS is separate and does not go through Better Auth.

### Current Auth Shape

Implemented auth pieces:

- Better Auth server is defined in `apps/web/lib/auth.ts`
- auth routes are exposed from `apps/web/app/api/auth/[...all]/route.ts`
- Better Auth uses Prisma adapter against `@repo/db`
- trusted origins are derived from runtime env in `@repo/config`
- email/password auth is enabled
- Better Auth client is exposed from `apps/web/lib/auth-client.ts`

Admin access is already resolved as two-step boundary:

- Better Auth proves user identity and session
- app database membership rows decide whether that user can access admin features in active market

### Why Auth Lives in Web

- Better Auth integrates most naturally with Next.js
- same-origin auth flows are simpler than cross-origin cookie orchestration
- Google OAuth callback handling is cleaner
- this keeps main auth entrypoint in one place

### Authorization Model

Authentication and authorization are not same thing.

Better Auth provides identity and session handling.

Backend and database own authorization:

- role model
- outlet assignments
- market scope
- permission checks
- super admin vs outlet admin rules
- delivery staff access rules

### Role Direction

Current schema already supports these business roles:

- super_admin
- owner
- outlet_admin
- restaurant_manager
- kitchen_manager
- delivery_staff
- kitchen_staff
- reports_viewer

Customer identity lives in main auth system and does not require membership row unless business access needs to be scoped.

KDS remains separate.

### Auth Boundary Rule

Do not encode full business permission model into auth library.

Use Better Auth for identity.
Use app database and API for business authorization.

## Frontend Architecture

### Main Direction

Web app should use layered frontend pattern.

Target stack:

- `axios` for HTTP client
- React Query for server state
- Zustand for client state only
- Better Auth client for auth/session operations
- shared contracts from `@repo/shared`

### State Ownership

Use smallest correct state owner.

- server data: React Query
- client-only durable UI/app state: Zustand
- local component-only state: `useState`
- auth/session: Better Auth

Do not use Zustand for server cache.
Do not use React Query for purely local UI toggles.

### Frontend Layering

Preferred structure inside `apps/web`:

```text
src/
  lib/
    api/
      client.ts          # central axios instance
      auth-client.ts     # Better Auth client
  services/
    orders.service.ts    # raw API requests only
    menu.service.ts
  hooks/
    queries/
      use-branches.ts
      use-menu.ts
    mutations/
      use-login.ts
      use-create-order.ts
  stores/
    cart-store.ts        # zustand stores only
  components/
  app/
```

Layer responsibilities:

- `lib/api/client.ts`: axios instance, headers, interceptors, base config
- `services/*`: API call functions, request/response parsing, no UI logic
- `hooks/queries/*`: query keys, `useQuery`, `useInfiniteQuery`, cache rules
- `hooks/mutations/*`: `useMutation`, invalidation, optimistic updates if needed
- `stores/*`: cart, checkout draft, UI state that is not server state
- `components/*`: rendering and user interaction, minimal orchestration only

### App Router Rule

Do not force everything into client components.

Use:

- server components for initial page composition and SEO-friendly reads
- client hooks for authenticated and interactive flows
- client state only where interactivity actually needs it

### Cart Rule

Cart should move to Zustand.

Cart is client state, not server cache.

## Backend Architecture

### Main Direction

API remains modular monolith.

Each feature should be built as cohesive module, not as random route files with duplicated logic.

Preferred structure inside `apps/api/src`:

```text
src/
  modules/
    auth/
    users/
    menu/
    orders/
    admin/
    delivery/
    kds/
  middleware/
  lib/
```

### Backend Layering

Within feature, keep responsibilities separated:

- route layer: HTTP wiring, middleware, request/response mapping
- service layer: business logic and orchestration
- DB access: Prisma queries, ideally behind service-level helpers when complexity grows
- shared validation: Zod schemas from `@repo/shared` when contracts are cross-app

### Backend Rules

- route handlers stay thin
- business rules do not live in React components
- DB models are not returned directly without shaping
- market and auth context are resolved before business logic executes
- permission checks happen on backend, never only in frontend

## Shared Contracts and Validation

### Package Ownership

`packages/shared` is home for shared contracts.

Put these in `@repo/shared`:

- cross-app Zod schemas
- API request contracts
- API response DTO schemas when shared across apps
- shared enums/constants
- shared helper types derived from Zod

Do not put every schema in `@repo/shared`.

Keep feature-local schemas near feature when they are only used in one place, such as:

- one-off frontend form helpers
- local filter schemas
- UI-only transformation helpers

### Contract Rule

When request or response crosses app boundary, define it as shared contract.

Source of truth order:

1. Zod schema
2. inferred TypeScript type
3. implementation usage

Prefer:

```ts
export const createOrderSchema = z.object({ ... })
export type CreateOrderInput = z.infer<typeof createOrderSchema>
```

Do not manually maintain parallel handwritten types when Zod schema already defines shape.

## API Conventions

### Base Path

- API base path: `/api/v1`

### Response Envelope

Success:

```json
{
  "data": {}
}
```

Success with metadata:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

Error:

```json
{
  "error": {
    "code": "SOME_ERROR_CODE",
    "message": "Human-readable message",
    "details": []
  }
}
```

### API Field Naming

Use `camelCase` in API payloads.

Examples:

- `branchCode`
- `guestName`
- `priceMinor`
- `createdAt`
- `isActive`

Do not mix:

- `snake_case` in API JSON
- `camelCase` in some routes and `snake_case` in others

### Money Fields

Store and transmit money in minor units.

Examples:

- `priceMinor`
- `subtotalMinor`
- `taxMinor`
- `totalMinor`

Do not send floating-point money values in API contracts.

### ID Fields

Use `id` for primary identifier of returned resource.

Use explicit foreign/resource ids for inputs and nested references.

Examples:

- `id`
- `branchId`
- `menuItemId`
- `orderId`

### Booleans

Boolean fields should read clearly as booleans.

Prefer:

- `isActive`
- `isAvailable`
- `isDefault`

Avoid vague booleans like `active`, `available`, or `default` in external contracts.

### Dates and Time

- use ISO 8601 strings in API responses
- suffix timestamps with `At` when they represent point in time
- use explicit names like `fulfillmentDate` for date-only business fields

Examples:

- `createdAt`
- `updatedAt`
- `expiresAt`
- `fulfillmentDate`

### Enums

Prefer lowercase snake-safe string enum values at database layer only where already established.

At TypeScript/API layer, keep enum members consistent with existing shared contracts.

Do not invent multiple labels for same concept.

## Naming Conventions

### Files

- React components: `kebab-case.tsx`
- hooks: `use-*.ts`
- Zustand stores: `*-store.ts`
- service files: `*.service.ts`
- query hooks: `use-*.ts`
- route modules: `*.routes.ts`
- middleware: `*.ts` with explicit suffix when useful, such as `auth.ts` or `request-context.ts`
- schema files: `*.schema.ts` when split out

Examples:

- `cart-sheet.tsx`
- `use-create-order.ts`
- `orders.service.ts`
- `admin.routes.ts`
- `order.schema.ts`

### Symbols

- components: `PascalCase`
- hooks: `useCamelCase`
- functions: `camelCase`
- variables: `camelCase`
- constants: `UPPER_SNAKE_CASE` only for true constants
- types/interfaces: `PascalCase`
- Zod schemas: `camelCaseSchema`

Examples:

- `CheckoutForm`
- `useBranches`
- `createOrder`
- `AUTH_COOKIE_NAME`
- `CreateOrderInput`
- `createOrderSchema`

### Route Naming

Use plural resource names for collections.

Prefer:

- `/orders`
- `/users/me`
- `/admin/outlets`

Avoid mixing singular and plural without reason.

### Query Keys

React Query keys should be tuple-based and stable.

Examples:

- `['branches', market]`
- `['branch-menu', branchCode]`
- `['order', orderNumber]`
- `['admin', 'outlet', outletId, 'staff']`

Do not use ad hoc string keys spread across components.

## Better Auth Integration Rules

- Better Auth server entrypoint lives in `apps/web`
- auth routes are mounted under `/api/auth/*`
- web uses Better Auth client APIs for sign-in and session reads
- API authorization decisions are still made in backend business routes
- do not build new custom password/session flows for customer or admin users unless there is hard requirement Better Auth cannot satisfy

## Current DB Shape

Core Prisma schema is split by concern under `packages/db/prisma/schema/`:

- `schema/schema.prisma`: generator and datasource entrypoint for multi-file schema
- `auth.prisma`: Better Auth identity tables (`users`, `sessions`, `accounts`, `verifications`)
- `organization.prisma`: brands, outlets, kitchens, delivery zones, and `user_memberships`
- `catalog.prisma`: categories and menu items
- `order.prisma`: orders, order items, status logs, preorder records, preorder slots, preorder slot items, and order amendments
- `payment.prisma`: payments, refunds, gift cards, gift card ledger, promo codes, and promo usage
- `customer.prisma`: customer profiles, saved addresses, staff profiles, and delivery partner profiles
- `operations.prisma`: delivery assignments, notifications, feedback, feedback replies, item-level feedback rows, platform config, and audit log
- `enums.prisma`: shared database enums
- `schema/migrations/*`: tracked Prisma migration SQL for modular schema

Current authorization data model:

- `User` is main identity record
- `UserMembership` links user to business role
- memberships may be global or outlet-scoped
- outlet-scoped access is filtered by market at runtime

Seed behavior:

- catalog and outlet baseline data are seeded per market
- Better Auth users are seeded for super admin and one outlet admin per market
- seeded auth identities are created through Better Auth-backed flows in seed script
- newer business tables are not broadly seeded yet

## Data and DB Rules

- Prisma schema is DB source of truth
- Prisma schema may be split across multiple `.prisma` files by domain, but it remains one DB source of truth
- API contracts are separate from Prisma models
- do not expose raw Prisma records blindly
- add app-specific authz tables/fields for roles and outlet assignments as needed
- keep KDS auth/device access isolated from customer and staff session design
- when schema files are split, keep docs, migration path references, and Prisma command assumptions aligned to actual entrypoint and migration directory

## Logging and Error Rules

- API logs must include request context where possible
- auth headers and cookies must stay redacted in logs
- API errors return structured error envelopes
- frontend should convert raw server errors into user-safe messages at hook or service boundary, not in every component

## Migration Rules From Current Code

Repo does not need big-bang rewrite.

Apply target architecture incrementally:

1. keep main auth flows on Better Auth in `apps/web`
2. extend backend authorization around memberships, outlet scope, and market-aware access
3. introduce central API client and service layer
4. introduce React Query for new server-state flows
5. move cart to Zustand
6. gradually replace direct `fetch` helpers and remaining ad hoc token handling
7. expand shared contracts to match rebuilt DB-backed business domains

New code should follow this file even if old code has not been migrated yet.

## Non-Goals

These are intentionally not goals right now:

- microservice extraction
- overdesigned event-driven infrastructure
- multiple frontend apps before they are needed
- custom auth reinvention for customer/admin users
- pushing every local UI helper into `@repo/shared`

## Decision Summary

- Better Auth in `apps/web`
- one central auth system for customer, admin, and delivery staff users
- KDS auth stays separate
- authorization stays in backend plus DB
- Prisma is organized as modular schema under `packages/db/prisma/schema`
- migrations are currently tracked under `packages/db/prisma/schema/migrations`
- business access is modeled through `user_memberships`
- host/domain resolves market
- shared contracts use Zod in `packages/shared`
- frontend moves toward axios plus React Query plus Zustand plus service/hooks layers
- backend stays modular monolith with thin route handlers
