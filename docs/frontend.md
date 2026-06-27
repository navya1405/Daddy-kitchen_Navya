# Frontend Guide

Read this before changing `apps/web`.

## Purpose

This doc keeps only the frontend rules that are easy to break and worth keeping current.

## Key Files

- `apps/web/app/globals.css` - design tokens and role themes
- `apps/web/proxy.ts` - optimistic auth gate for selected routes
- `apps/web/lib/auth.ts` - Better Auth server setup
- `apps/web/lib/auth-client.ts` - Better Auth client
- `apps/web/hooks/use-auth.ts` - client session hook
- `apps/web/lib/public-api.ts` - public server-side data helpers
- `apps/web/lib/protected-api.ts` - protected server-side API helper
- `apps/web/lib/api/client.ts` - client-side API client
- `apps/web/providers/query-provider.tsx` - React Query provider
- `apps/web/stores/cart.ts` - cart store
- `apps/web/services/admin/media.service.ts` - admin media upload/delete/download service calls
- `apps/web/hooks/admin/media/` - admin media upload, delete, and private download hooks
- `apps/web/components/admin/image-upload.tsx` - reusable admin image upload control
- `apps/web/components.json` - shadcn registry config

## Recommended Skills

- `frontend-component-writer` for normal pages, components, forms, and responsive UI work
- `frontend-design` for visually novel or brand-sensitive surfaces
- `shadcn` for primitives, `components/ui`, and `components.json` changes
- `api-integration` when the frontend change also wires data to `apps/api` or `@repo/shared`
- `api-module-writer` when the frontend task also requires a new or changed backend endpoint in `apps/api`
- `market-aware-prisma-change` when the change also needs Prisma schema or migration work

## Hard Rules

- Default to server components. Add `"use client"` only for state, effects, handlers, or browser APIs.
- Keep page files thin: fetch data, handle redirects, compose UI.
- Put components at the narrowest scope first. Promote to shared only after a second real caller.
- Use shadcn primitives for base controls. Do not hand-roll primitives that already exist.
- Use `lucide-react` for icons.
- Use `cn()` from `@/lib/utils` for class composition.
- Money stays in minor units. Format with `formatMoney()`.
- Media upload behavior and storage conventions live in `docs/media-mgmt-implementation.md`.

## Auth

- Better Auth lives in `apps/web`.
- `apps/web/proxy.ts` is optimistic only. It checks for a session cookie and redirects signed-out users away from protected routes.
- Protected server components must still call `auth.api.getSession({ headers })`. Middleware is not a security boundary.
- `useAuth()` is for client UI state only. Do not use it as the authoritative gate for protected data.

## Data Fetching

- Public server-rendered data currently comes from `apps/web/lib/public-api.ts`.
- Protected server-rendered data should go through `fetchAuthorizedApi()` in `apps/web/lib/protected-api.ts`.
- Client-side API work should go through `apps/web/lib/api/client.ts` and feature services.
- Validate API payloads with Zod where contracts matter.
- Keep server data in server fetches or React Query. Do not mirror it into Zustand just to render it.

## Cache Revalidation

- Public server fetches in `lib/public-api.ts` use Next's data cache with both time-based `revalidate` windows and cache `tags` (`public-catalog`, `public-preorder`, plus `:<outletCode>` variants).
- `apps/web/app/(apis)/internal/revalidate/route.ts` is the on-demand bust endpoint. `apps/api` POSTs to it (per-market `publicUrl`) after public-facing admin mutations; it calls `revalidateTag(tag, "max")` for each allowed tag.
- It is guarded by the shared `REVALIDATE_SECRET` env (sent as `x-revalidate-secret`). Optional in dev, required in production. Only tags under the allow-list prefixes are honored.
- When adding a new public-facing cached fetch, attach a tag in one of those families so the existing API triggers keep it fresh; otherwise it only refreshes on its time window.

## Media Uploads

- Use `useMediaUpload(target, market)` for admin browser-to-S3 uploads.
- Use `ImageUpload` for admin image fields instead of creating one-off file inputs.
- Use `mediaTargetMimeTypes` and `mediaTargetMaxSize` from `@repo/shared` for validation; do not duplicate media limits in components.
- Public image uploads must pass the owning entity id so the API can authorize the target entity.
- Persist the returned `cdnUrl` on entities that store image URLs.
- When replacing or removing a persisted image URL, call the media delete-by-url service so the S3 object and `MediaAsset` row are removed too.
- Use `useAdminMediaDownload(market)` for private media downloads; public media should render directly from its CDN URL.

## Error & Empty States

- When a server-side fetch returns `null` (API unreachable or no data), render `PageStatusPanel` from `apps/web/components/shared/page-status-panel.tsx` instead of a silent empty page or a hand-rolled "something went wrong" block.
- For route-level uncaught errors, add a co-located `error.tsx` (Next.js error boundary). Reuse `PageStatusPanel` inside it for consistency unless the route has a deliberate brand-specific layout.
- Do not ship mock-data fallbacks for production pages. If the API is unavailable, surface the error — do not paper over it with fixtures.
- Use the `frontend-component-writer` skill when adding or refactoring these states, and the `api-integration` skill when the error path depends on the contract in `apps/api` / `@repo/shared`.

## State Ownership

- React Query is for server state.
- Zustand is for client-only app state.
- Local component state stays local.
- `apps/web/stores/cart.ts` is the single source of truth for cart state. Do not add a parallel cart store or bring back a `CartProvider`.

## Styling

- Use tokens from `apps/web/app/globals.css`. Do not hardcode random hex values in components.
- Public-screen brand is blue (`--brand-primary: #2563eb`). A full primary tint ladder (`--primary-50` … `--primary-950`) is exposed via `@theme inline`, so prefer `bg-primary-100`, `text-primary-900`, `ring-primary-200/40`, etc. over raw Tailwind color classes (`bg-blue-500`, `bg-orange-50`).
- Role-scoped themes also live in `globals.css` through `[data-role="..."]` blocks (`admin`, `superadmin`). `superadmin` is teal (hardcoded `#068f8c`); `admin` currently inherits the public `--brand-primary` for `--primary` and overlays its own warm accents (`--accent: #ea580c`).
- If a missing token is needed, add it to `globals.css` and wire it through `@theme inline`.
- Use `apps/web/app/dev/design-system/page.tsx` as the live visual reference when updating shared UI.

## Verification

Prefer these checks after meaningful frontend changes:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
```
