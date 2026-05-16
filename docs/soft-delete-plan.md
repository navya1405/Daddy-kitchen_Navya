# Soft Delete Lifecycle

Current implementation reference for the repo soft-delete policy.

## Status

Implemented in code. This is no longer a proposal.

Core files:

- `packages/db/src/extensions/soft-delete.ts` - Prisma Client extension, model allow-list, audit hooks, `$unfiltered`, request context helpers
- `packages/db/prisma/schema/*.prisma` - `deletedAt`, `deletedBy`, `anonymizedAt`, FK hardening, and schema comments
- `packages/db/prisma/schema/migrations/*soft_delete*` and `*active_unique_indexes*` - columns, indexes, FK changes
- `apps/api/src/modules/retention/soft-delete-retention.ts` - retention, purge, and PII anonymization job
- `apps/api/src/modules/auth/authz.middleware.ts` - request-scoped Prisma audit context
- `apps/api/src/modules/account/account.routes.ts` - user erasure endpoint
- `apps/api/src/modules/superadmin/superadmin.service.ts` - explicit outlet subtree soft-delete

## Model Tiers

Tier A: immutable financial/audit/order records. No delete API; lifecycle is represented by status or append-only logs.

- `Order`, `OrderItem`, `OrderStatusLog`, `OrderAmendment`
- `Payment`, `Refund`, `GiftCardLedger`, `PromoUsage`
- `AuditLog`
- `PreOrderSlot`, `PreOrderSlotItem`

Tier B: soft-deleted with `deletedAt` and `deletedBy`.

- `MenuItem`, `Category`, `Brand`, `Outlet`, `Kitchen`, `DeliveryZone`, `OutletBanner`
- `PromoCode`, `GiftCard`
- `SavedAddress`, `StaffProfile`, `DeliveryPartnerProfile`, `MediaAsset`, `UserMembership`

Tier C: soft-deleted plus PII anonymization with `anonymizedAt`.

- `User`
- `CustomerProfile`

Tier D: hard-delete remains valid for short-lived/auth-provider records.

- `Session`, `Account`, `Verification`, `Notification`
- Feedback models currently remain outside the soft-delete allow-list unless product policy changes.

## Runtime Rules

- Application code imports `prisma` from `@repo/db`; do not instantiate `PrismaClient` directly in API services.
- Normal reads on Tier B/C models automatically exclude rows where `deletedAt` is not null.
- `delete` and `deleteMany` on Tier B/C delegates are rewritten to `update`/`updateMany` with `deletedAt` and `deletedBy`.
- `findMany`, `findFirst`, `findUnique`, `count`, `aggregate`, `groupBy`, and `updateMany` are scoped to active rows unless explicitly opted out.
- Nested list relations in `include`/`select` are filtered for configured soft-delete models by the extension.
- Use `includeDeleted: true` for an intentional per-query escape hatch.
- Use `prisma.$unfiltered` only for admin/reporting/retention/anonymization paths that must see or hard-delete soft-deleted rows.
- Request-scoped audit context is set through `runWithPrismaContext` in auth middleware; `deletedBy`, audit actor, market, and request id come from that context when available.

## Auditing

The extension writes `AuditLog` rows for intercepted soft-delete, restore, and hard-delete actions:

- `SOFT_DELETE`
- `RESTORE`
- `HARD_DELETE`

Audit rows use `module: "soft-delete"`, `entityType`, `entityId`, `actorUserId`, `actorType`, `market`, and `requestId`.

Service code that performs manual multi-model soft-delete inside a transaction must create equivalent audit rows itself. `deleteOutlet` is the current example.

## Retention And Erasure

- API startup runs the soft-delete retention job once per day outside `test`.
- Tier B rows older than the market purge window are hard-deleted through `$unfiltered`; rows still protected by FK references are retained.
- Tier C rows older than the market anonymization window are anonymized and kept for FK integrity.
- User erasure is exposed as `POST /api/v1/account/erasure`; it soft-deletes the account-owned rows and immediately anonymizes PII.
- Retention config lives in `packages/config`:
  - `UK_SOFT_DELETE_PURGE_DAYS`, `IN_SOFT_DELETE_PURGE_DAYS` default to `90`
  - `UK_USER_ANONYMIZE_DAYS`, `IN_USER_ANONYMIZE_DAYS` default to `30`

Current anonymization behavior:

- `User`: `name` becomes `Deleted user`, `email` becomes `deleted+<id>@daddyskitchen.invalid`, `emailVerified` becomes `false`, `image` becomes `null`, `anonymizedAt` is set.
- `CustomerProfile`: `phone` and `preferredRegionCode` become `null`, `marketingOptIn` becomes `false`, `anonymizedAt` is set.

## Database Notes

- Soft-delete columns are mapped to snake_case database columns: `deleted_at`, `deleted_by`, `anonymized_at`.
- Tier B/C models have indexes on `deletedAt` and `deletedBy`; Tier C also indexes `anonymizedAt`.
- Foreign keys that would hard-delete Tier B/C parents were hardened to `Restrict` or `SetNull` as appropriate.
- Partial active-row unique indexes exist in raw SQL migrations because Prisma schema cannot express partial indexes.
- Existing Prisma `@unique` / `@@unique` declarations are intentionally still present for service-layer compatibility. This means identifier reuse after soft-delete is not fully enabled until a later migration drops the original unique constraints.

## API And Service Rules

- Keep Prisma access in services, not controllers.
- Do not expose delete endpoints for Tier A models; tests assert these routes are absent and API modules do not call hard delete on immutable delegates.
- When deleting a parent with soft-deletable children, do not rely on DB cascade. Soft-delete the affected children explicitly in the same transaction and audit them.
- Return DTOs, not raw Prisma models, especially when using `$unfiltered`.
- Raw SQL bypasses the extension; every raw query touching Tier B/C data must consciously handle `deleted_at`.

## Verification

Relevant tests include:

- `apps/api/src/test/tier-a-enforcement.test.ts`
- `apps/api/src/test/soft-delete-retention.test.ts`
- API integration tests that assert public/admin lists exclude soft-deleted rows

After changing this lifecycle, prefer:

```bash
pnpm exec turbo typecheck
pnpm --filter @repo/api test
```
