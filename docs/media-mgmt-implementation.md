# Media Management

Last reviewed: 2026-06-14

## Overview

Media uses one shared S3 bucket per stage, one CloudFront distribution, and market-prefixed object keys. Admin uploads go directly from the browser to S3 using presigned `PUT` URLs. The API never proxies file bytes; it issues upload permissions, confirms uploads, records metadata, deletes assets, and signs private download URLs.

| Tier    | Content                                               | Access           | Serve via                        |
| ------- | ----------------------------------------------------- | ---------------- | -------------------------------- |
| Public  | Menu item images, brand logos, banners, review photos | Unsigned CDN URL | CloudFront public path           |
| Private | CSV exports, invoices, receipts, audit/GDPR exports   | Signed URL       | CloudFront signed URL, short TTL |

## Current Status

Implemented in the repo:

- Prisma `MediaAsset` model, `MediaTarget` enum, migration, and `User` upload relation.
- Shared media contracts, target lists, MIME limits, max-size limits, response schemas, and exports in `@repo/shared`.
- Config/env support for S3, CDN, and private CloudFront signing.
- API S3 helpers in `apps/api/src/lib/s3.ts`.
- Admin media API module mounted at `/admin/media`.
- Public and private presigned upload flow.
- Upload confirmation with S3 `HeadObject`, size/MIME revalidation, and invalid-object cleanup.
- Delete by media id and delete by CDN URL.
- Private download URL generation through CloudFront signing.
- Stale unconfirmed media cleanup at API startup.
- Reusable web media services and hooks.
- Reusable admin `<ImageUpload />` component with validation, drag/drop, preview, progress, and removal support.
- Admin menu item, banner, and brand image upload wiring.
- A private media sample component for validating private upload/download behavior.

Implemented outside the repo for production:

- S3 bucket `dk-media-production-135755362643` in `eu-west-2`.
- CloudFront distribution `E19M9VJ4CULS0M` at
  `https://d2k9cbf308fahx.cloudfront.net`.
- S3 CORS for the temporary UK and India `agri-receipts.in` domains plus local
  development origins.
- Lifecycle rule, CloudFront OAC, signing public key `K2IYA1O4EKAZO`, and key
  group `d49209db-f194-460d-a9c1-c1fffe1b4ed9`.
- Public CDN read-through verified with `scripts/test-media-cdn.ts`.

Still optional or future work:

- Custom CDN domain such as `cdn.agri-receipts.in` or the final production CDN domain; current environments can use the default CloudFront domain.
- Image resizing/optimization via CloudFront Function, Lambda@Edge, or a separate image service.
- Production export/invoice/audit producers that write private assets server-side. The generic private upload/download API path already exists.

## Key Convention

Object keys always start with the request market and access tier:

```text
{market}/public/{target}/{entityId}/{uuid}.{ext}
{market}/private/{target}/{yyyy-mm-dd}/{uuid}.{ext}
```

Targets use hyphenated slugs in object keys and snake_case enum values in API payloads.

| API target        | Example key                                       |
| ----------------- | ------------------------------------------------- |
| `menu_item_image` | `uk/public/menu-item-image/abc123/550e8400.jpg`   |
| `brand_logo`      | `uk/public/brand-logo/def456/550e8400.png`        |
| `banner`          | `uk/public/banner/ghi789/550e8400.jpg`            |
| `banner_mobile`   | `uk/public/banner-mobile/ghi789/550e8400.jpg`     |
| `review_photo`    | `uk/public/review-photo/jkl012/550e8400.jpg`      |
| `export`          | `uk/private/export/2026-05-12/550e8400.csv`       |
| `invoice`         | `uk/private/invoice/2026-05-12/550e8400.pdf`      |
| `audit_export`    | `uk/private/audit-export/2026-05-12/550e8400.csv` |

Public targets require `entityId`. The service verifies that the admin can access the target entity before issuing an upload URL. Private targets use the UTC date segment and do not attach an entity id.

## Architecture

```text
Public upload flow:
  Admin UI -> POST /admin/media/presigned-upload
  API -> creates pending MediaAsset row and returns { uploadUrl, objectKey, cdnUrl }
  Admin UI -> PUT uploadUrl directly to S3
  Admin UI -> POST /admin/media/confirm { objectKey }
  API -> verifies S3 object and marks MediaAsset uploaded
  Admin UI -> saves cdnUrl on the owning entity

Public serve flow:
  Browser -> <img src="{CDN_BASE_URL}/{market}/public/..." />
  CloudFront -> S3 origin on cache miss

Private download flow:
  Admin UI -> GET /admin/media/download?key=...
  API -> verifies media access and returns signed CloudFront URL
  Admin UI -> opens/downloads signed URL before expiry
```

## Data Model

`MediaAsset` lives in `packages/db/prisma/schema/media.prisma` and maps to `media_assets`.

Important fields:

- `market` scopes assets to UK/IN.
- `target` stores the `MediaTarget` enum.
- `entityId` links public media to the owning entity where applicable.
- `objectKey` is unique and is the canonical storage key.
- `cdnUrl` is the persistent public-facing asset URL.
- `uploadedAt` is `null` while the upload is pending.
- `uploadedByUserId` supports ownership/access checks and auditability.

`MediaTarget` values:

```text
menu_item_image
brand_logo
banner
banner_mobile
review_photo
export
invoice
```

## Shared Contracts

Canonical media contracts live in `packages/shared/src/schemas/media.ts` and are re-exported from `packages/shared/src/index.ts`.

Shared exports include:

- `mediaTargetSchema`, `MediaTarget`
- `publicMediaTargets`, `privateMediaTargets`
- `mediaTargetMimeTypes`, `mediaTargetMaxSize`
- `PresignedUploadRequestSchema`, `PresignedUploadResponseSchema`
- `ConfirmUploadRequestSchema`
- `DeleteMediaByUrlRequestSchema`
- `MediaDownloadQuerySchema`, `MediaDownloadResponseSchema`
- `MediaAssetDtoSchema`

Allowed MIME types and size limits are enforced before presigning and again during confirmation after reading S3 object metadata.

## API Module

Files:

```text
apps/api/src/lib/s3.ts
apps/api/src/modules/admin/media/media.routes.ts
apps/api/src/modules/admin/media/media.controller.ts
apps/api/src/modules/admin/media/media.service.ts
apps/api/src/modules/admin/media/media.schemas.ts
apps/api/src/modules/admin/media/media-cleanup.ts
```

### `POST /admin/media/presigned-upload`

Creates a pending `MediaAsset` row and returns a presigned S3 `PUT` URL.

Request:

```json
{
  "fileName": "burger.jpg",
  "mimeType": "image/jpeg",
  "target": "menu_item_image",
  "entityId": "00000000-0000-0000-0000-000000000000"
}
```

Response data:

```json
{
  "uploadUrl": "https://...",
  "objectKey": "uk/public/menu-item-image/00000000-0000-0000-0000-000000000000/550e8400.jpg",
  "cdnUrl": "https://...cloudfront.net/uk/public/menu-item-image/00000000-0000-0000-0000-000000000000/550e8400.jpg",
  "expiresInSeconds": 300,
  "maxSizeBytes": 5242880
}
```

Behavior:

- Requires configured `AWS_S3_BUCKET` and `CDN_BASE_URL`.
- Validates MIME type against the target allow-list.
- Requires and authorizes `entityId` for public targets.
- Builds a market-prefixed key.
- Presigned upload TTL is 5 minutes.

### `POST /admin/media/confirm`

Confirms a completed upload and returns `MediaAssetDto`.

Request:

```json
{
  "objectKey": "uk/public/menu-item-image/00000000-0000-0000-0000-000000000000/550e8400.jpg"
}
```

Behavior:

- Finds the pending asset by `objectKey` and request market.
- Verifies access by uploader or target entity authorization.
- Reads S3 metadata with `HeadObject`.
- Rejects missing objects with conflict.
- Revalidates size and MIME type from stored object metadata.
- Deletes the S3 object before returning validation errors for too-large or invalid-MIME uploads.
- Sets `uploadedAt`, `sizeBytes`, and normalized `mimeType`.

### `DELETE /admin/media/:id`

Deletes the S3 object and `MediaAsset` row by asset id.

### `DELETE /admin/media/by-url`

Deletes the S3 object and `MediaAsset` row by persisted CDN URL.

This is used by admin forms when a user removes or replaces an image but the entity stores only the CDN URL.

Request:

```json
{
  "cdnUrl": "https://...cloudfront.net/uk/public/menu-item-image/.../550e8400.jpg"
}
```

### `GET /admin/media/download`

Returns a signed CloudFront URL for private assets only.

Query:

```text
?key=uk/private/export/2026-05-12/550e8400.csv
```

Behavior:

- Public assets return `MEDIA_DOWNLOAD_NOT_REQUIRED` because their CDN URLs are already viewable.
- Private downloads require `CDN_BASE_URL`, `CF_KEY_PAIR_ID`, and `CF_PRIVATE_KEY`.
- Signed download TTL is 60 seconds.
- `CF_KEY_PAIR_ID` must be the CloudFront public key id, not a PEM key.

## Frontend Integration

Files:

```text
apps/web/services/admin/media.service.ts
apps/web/hooks/admin/media/use-media-upload.ts
apps/web/hooks/admin/media/use-media-download.ts
apps/web/hooks/admin/media/use-media-delete.ts
apps/web/components/admin/image-upload.tsx
```

Current admin wiring:

- Menu item create/edit uses `menu_item_image` uploads.
- Banner create/edit uses `banner` and `banner_mobile` uploads.
- Brand management uses `brand_logo` uploads.
- Removal/replacement paths call `DELETE /admin/media/by-url` when a persisted CDN URL should be deleted.
- `private-media-sample.tsx` demonstrates private target upload plus signed download.

Use the shared `mediaTargetMimeTypes` and `mediaTargetMaxSize` values for client-side validation. Do not duplicate file rules in UI code.

## Cleanup

Uploads that are presigned but never confirmed leave a pending DB row and may leave an S3 object. `apps/api/src/modules/admin/media/media-cleanup.ts` runs during API startup and removes unconfirmed media older than 24 hours when media storage is configured.

The production S3 lifecycle rule also aborts incomplete multipart uploads after 1 day.

## Infrastructure

Media env vars are defined in `packages/config/src/index.ts` and documented in `docs/not/infra.md`.

| Variable                | Purpose                    | Required                           |
| ----------------------- | -------------------------- | ---------------------------------- |
| `AWS_S3_BUCKET`         | Bucket name                | Yes for media features             |
| `AWS_S3_REGION`         | Bucket region              | Defaults to `eu-west-2`            |
| `AWS_ACCESS_KEY_ID`     | IAM access key             | Optional when runtime role is used |
| `AWS_SECRET_ACCESS_KEY` | IAM secret key             | Optional when runtime role is used |
| `CDN_BASE_URL`          | CloudFront base URL        | Yes for media flows                |
| `CF_KEY_PAIR_ID`        | CloudFront public key id   | Only for private downloads         |
| `CF_PRIVATE_KEY`        | CloudFront private key PEM | Only for private downloads         |

S3 CORS must allow admin origins to send `PUT` with `Content-Type`.

## Hard Rules

- Never persist raw S3 URLs as application asset URLs. Persist CDN URLs.
- Never proxy file bytes through the API for admin uploads.
- Keep media keys market-prefixed and access-tier-prefixed.
- Use `@repo/shared` media contracts for target names, file types, and sizes.
- Public media is viewed through unsigned CloudFront URLs.
- Private media is viewed through signed CloudFront URLs from `/admin/media/download`.
- Public uploads must be tied to an entity id and authorization check.
- Remove obsolete persisted assets through the media delete endpoints instead of only clearing entity URL fields.

## Verification

Useful checks after media changes:

```bash
pnpm --filter @repo/api test -- admin-media
pnpm --filter @repo/api typecheck
pnpm --filter @repo/web typecheck
pnpm exec turbo typecheck
```
