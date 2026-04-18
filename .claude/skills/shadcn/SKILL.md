---
name: shadcn
description: Work with shadcn/ui inside this repo's Next.js app. Use this skill whenever the task involves `apps/web/components/ui`, `apps/web/components.json`, adding or fixing a Dialog, Sheet, Select, Table, Form, Combobox, Drawer, or any other shadcn primitive, or when the user wants to install, style, debug, or compose shadcn components in the web app.
---

Use this skill for shadcn work in `apps/web`.

## Repo context

- App: `apps/web`
- shadcn config: `apps/web/components.json`
- Primitive location: `apps/web/components/ui/`
- Design tokens: `apps/web/app/globals.css`
- Frontend guide: `docs/frontend.md`
- Docs index: `docs/README.md`
- Live reference page: `apps/web/app/dev/design-system/page.tsx`

This repo already uses:

- `style: "radix-nova"`
- Tailwind v4 with CSS variables
- `lucide-react` as the only icon library
- aliases like `@/components`, `@/components/ui`, `@/lib/utils`

## What good looks like here

- Prefer the generated shadcn primitive over hand-rolling base controls.
- Keep primitives in `components/ui/` close to generated structure unless the repo clearly needs a local tweak.
- Style with existing tokens like `bg-primary`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-surface-warm`.
- Reuse `cn()` from `@/lib/utils`.
- Follow existing file style in `components/ui/`: kebab-case files, PascalCase exports, concise wrappers.
- Preserve server/client boundaries. Only add `"use client"` when the primitive actually needs it.

## Workflow

1. Read `docs/frontend.md` first if the task is not trivial.
2. Inspect `apps/web/components.json` and an existing primitive in `apps/web/components/ui/` to match local conventions.
3. If shadcn already provides the primitive, add or update it instead of creating a bespoke base component.
4. After generation, make only the smallest repo-specific edits needed:
   - align spacing, radius, and color usage with existing primitives
   - keep imports on project aliases
   - keep icons on `lucide-react`
   - avoid introducing hardcoded hex values
5. If the component becomes part of the shared visual language, add a preview to `apps/web/app/dev/design-system/page.tsx`.
6. Verify the web app still typechecks.

## Local rules

- Do not introduce another component library.
- Do not add raw `.js` extensions to imports.
- Do not scatter custom colors inside primitives; add or reuse tokens in `globals.css`.
- Do not rewrite a primitive from scratch just to make a small style change.
- If the task is mostly about standard UI implementation, pair with `frontend-component-writer`.
- If a task is mostly about creating a distinctive page or feature surface, use the `frontend-design` skill alongside this one.

## Component placement

- `components/ui/`: primitives and low-level wrappers
- `components/shared/`: reusable app-level building blocks composed from primitives
- `components/<feature>/`: page or flow-specific compositions

If the user asks for a card, hero, dashboard tile, menu section, or other branded surface, compose from shadcn primitives but keep the branded component outside `components/ui/`.

## Verification

Prefer these checks after meaningful changes:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
```

If you add a new primitive or visible variant, also inspect `apps/web/app/dev/design-system/page.tsx` to decide whether the new state should be showcased there.
