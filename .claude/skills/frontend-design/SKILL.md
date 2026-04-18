---
name: frontend-design
description: Design and implement polished user-facing UI for this repo's web app without breaking its existing visual language. Use this skill whenever the user wants a new page, section, card, dashboard surface, layout refresh, or any frontend work in `apps/web` where design quality matters and the result should feel intentional instead of generic.
---

Use this skill for distinctive UI work in `apps/web`.

## Repo context

- Frontend guide: `docs/frontend.md`
- Docs index: `docs/README.md`
- Design tokens: `apps/web/app/globals.css`
- Design-system page: `apps/web/app/dev/design-system/page.tsx`
- shadcn config: `apps/web/components.json`
- Shared primitives: `apps/web/components/ui/`

The core public visual language is already defined:

- tone: clean, warm, confident
- font: Plus Jakarta Sans
- primary: warm terracotta/orange
- accent: sage green
- surfaces: soft warm neutrals

There are also role-scoped themes in `globals.css` such as `data-role="superadmin"`. Preserve the active role's visual system instead of inventing a separate one.

## Design goals for this repo

- Make the UI feel designed, not generated.
- Stay within the repo's established system before inventing a new aesthetic.
- Prefer strong composition, spacing, hierarchy, and token usage over decorative noise.
- Ship responsive layouts that work on mobile and desktop.

## Workflow

1. Read `docs/frontend.md` first.
2. Inspect nearby route, feature, and shared components so the new UI lands at the narrowest correct scope.
3. Start from the existing design language:
   - use tokens from `globals.css`
   - use shadcn primitives from `components/ui/`
   - use `lucide-react` for icons
4. Only add new tokens when the current system cannot express the design cleanly. If you add one, wire it through `@theme inline` and the relevant role block in `globals.css`.
5. Default to server components. Opt into client components only for state, effects, browser APIs, or event handlers.
6. If a new shared building block emerges, place it in `components/shared/` and consider adding it to `app/dev/design-system/page.tsx`.
7. If the task also changes API integration or shared DTO contracts, pair this skill with `api-integration`.
8. Verify type safety when the edit is substantial.

## Local implementation rules

- Never hardcode random hex colors in components.
- Do not bypass the design system for base controls; use shadcn primitives.
- Keep page files thin: fetch + compose. Move larger UI blocks into feature components.
- Follow file naming rules: kebab-case files, PascalCase component names.
- Use `cn()` from `@/lib/utils` for class merging.
- Use `formatMoney()` from `@/lib/money` for prices.

## Aesthetic guidance

For this repo, "avoid AI slop" does not mean "be flashy." It means the work should feel deliberate.

Favor:

- confident spacing and alignment
- clear typography hierarchy
- warm surfaces and restrained accent color
- components that feel tactile and product-specific
- contrast through layout, scale, and rhythm

Avoid:

- generic gradient-heavy hero sections
- arbitrary glassmorphism
- random font swaps
- purple/blue SaaS aesthetics that clash with the brand
- over-animating utilitarian flows

When working on admin or superadmin screens, optimize for clarity and operational speed first, then polish.

## When to pair with shadcn

If the task needs a new primitive, variant, or low-level control, use the `shadcn` skill too. This skill should own the surface design and composition; `shadcn` should own primitive selection and integration.

## Verification

Prefer these checks after meaningful changes:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
```

If the change adds a reusable visual pattern, update `apps/web/app/dev/design-system/page.tsx` so the repo keeps a living reference.
