---
name: frontend-component-writer
description: Write frontend components and pages for this repo's web app in a clean, maintainable way. Use this skill whenever the user asks to build or update UI in `apps/web`, especially responsive components, feature sections, route pages, dashboards, forms, or composed screens that should use the design system and shadcn consistently without overcomplicating the code.
---

Use this skill for everyday frontend implementation in `apps/web`.

## Repo context

- Frontend guide: `docs/frontend.md`
- Media management guide: `docs/media-mgmt-implementation.md`
- Docs index: `docs/README.md`
- Design tokens: `apps/web/app/globals.css`
- shadcn config: `apps/web/components.json`
- Primitives: `apps/web/components/ui/`
- Shared components: `apps/web/components/shared/`
- Live reference: `apps/web/app/dev/design-system/page.tsx`

This skill is for building production UI that is responsive, consistent, and easy to extend. It is not the place to chase novelty for its own sake.

## What this skill should optimize for

- full responsive behavior on mobile and desktop
- token-based styling, never random hardcoded colors
- consistent use of shadcn primitives for base controls
- small, readable components with clear ownership
- minimal correct abstractions
- feature code that fits the current repo structure

## Workflow

1. Read `docs/frontend.md` before substantial UI work.
2. Decide the narrowest correct home for the code:
   - `components/ui/` only for shadcn primitives
   - `components/shared/` for reusable prop-driven building blocks
   - `components/<feature>/` for feature-specific UI
   - `app/<group>/<segment>/page.tsx` for page composition only
3. Default to a server component. Add `"use client"` only when state, effects, handlers, or browser APIs are required.
4. Compose from existing primitives first: `Button`, `Card`, `Input`, `Dialog`, `Sheet`, `Tabs`, and other `components/ui/*` building blocks.
5. If a primitive is missing, use the `shadcn` skill rather than hand-rolling the base control.
6. If the UI surface is visually novel or highly brand-sensitive, pair this skill with `frontend-design`.
7. If the task also changes API routes, DTOs, or frontend-to-backend wiring, pair this skill with `api-integration`.
8. Keep page files thin and move larger UI blocks into feature components as they grow.
9. For admin image/file uploads, read `docs/media-mgmt-implementation.md` and reuse the existing media services, hooks, and `ImageUpload` component.

## Local implementation rules

- Use tokens from `apps/web/app/globals.css` such as `bg-primary`, `bg-card`, `bg-surface-warm`, `text-muted-foreground`, and `border-border`.
- Use `cn()` from `@/lib/utils` for class composition.
- Use `lucide-react` only for icons.
- Use kebab-case file names and PascalCase component names.
- Prefer `type ComponentProps = { ... }` over `interface` unless extending.
- Use `formatMoney()` from `@/lib/money` for prices.
- Keep components at the narrowest scope until a second caller justifies promotion.
- Use `mediaTargetMimeTypes` and `mediaTargetMaxSize` from `@repo/shared` for media validation instead of duplicating limits.
- Public image form fields should persist confirmed CDN URLs and should delete obsolete persisted CDN URLs through the admin media service.

## Responsiveness rules

- Build mobile-first.
- Ensure layouts work at small widths before adding larger breakpoints.
- Prefer simple responsive primitives like stacked-to-grid transitions, flexible gaps, and constrained widths over separate mobile and desktop implementations.
- Avoid brittle fixed heights and magic pixel positioning unless there is a clear visual reason.
- Make tap targets and spacing comfortable on touch devices.

## Maintainability rules

- Keep logic close to use unless multiple callers justify extraction.
- Do not create helper functions or wrapper components that only save one or two lines.
- Do not introduce duplicate component patterns when an existing shared component can be extended.
- Do not mirror server data into local state or Zustand just to render it.
- Keep markup readable; split a component when the JSX becomes hard to scan, not pre-emptively.

## Clean page pattern

- Page: fetch and compose.
- Feature component: owns UI behavior for that screen.
- Shared component: reusable, prop-driven, no feature-specific data fetching.
- Primitive: shadcn-level base control.

## Verification

Prefer these checks after meaningful work:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
```

If you add a reusable visual pattern, consider updating `apps/web/app/dev/design-system/page.tsx` so the repo keeps a current reference.
