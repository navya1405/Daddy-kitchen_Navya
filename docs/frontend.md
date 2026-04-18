# Frontend Guide — `apps/web`

Authoritative reference for the Next.js frontend. Read this before adding
routes, components, data calls, or UI state. If you change a pattern here,
update this doc in the same PR.

**Companion docs**: `docs/architecture.md` (repo conventions),
`docs/backend.md` (API server), `docs/module-resolution.md` (imports).

---

## 1. Stack

- **Next.js 16** — App Router, React Server Components by default, React 19.
- **Tailwind v4** — config-less, tokens live in `app/globals.css` under
  `@theme inline`. Shadcn is configured in `components.json` with the
  `radix-nova` style.
- **shadcn/ui + Radix UI** — primitives in `components/ui/`. Add new
  primitives via the `shadcn` skill (see §10).
- **TanStack Query v5** — server-state cache for client components.
  Provider in `providers/query-provider.tsx`.
- **Zustand v5** — client-only UI and cart state. Stores in `stores/`.
- **better-auth v1.6** — sessions + cookies. Server helper in
  `lib/auth.ts`; client helper in `lib/auth-client.ts`.
- **Zod v4** — runtime validation for all API responses.
- **lucide-react** — the only icon library.

---

## 2. Setup

```bash
pnpm install
cp env/.env.development.uk.example env/.env.development.uk   # fill real values
make db-generate uk && make db-migrate-deploy uk && make db-seed uk
make dev uk            # runs web + api together
# or isolate: make dev-web uk   # Next.js on :3000
```

Before opening a PR:

```bash
pnpm --filter @repo/web typecheck   # must be clean
pnpm --filter @repo/web lint        # --max-warnings 0
```

---

## 3. Directory Layout

```
apps/web/
├── app/
│   ├── layout.tsx               ← root <html>, QueryProvider, fonts
│   ├── globals.css              ← Tailwind + design tokens (single source)
│   ├── (public)/                ← public marketing + ordering flow
│   │   ├── layout.tsx           ← header/footer, CartBottomSheet
│   │   ├── page.tsx             ← home
│   │   ├── outlets/[outletCode]/page.tsx
│   │   ├── search/  account/  orders/[orderNumber]/  login/  signup/
│   ├── (protected)/             ← admin/, superadmin/ (auth gated)
│   ├── (apis)/api/              ← route handlers (auth, health)
│   ├── dev/design-system/       ← living style guide — see §10
│   └── kds/                     ← kitchen display system
├── components/
│   ├── ui/                      ← shadcn primitives (generated, editable)
│   ├── layout/                  ← PublicHeader, PublicFooter, *Nav, containers
│   ├── shared/                  ← reusable: KitchenCard, MenuItemCard, etc.
│   ├── home/                    ← home-page feature components
│   ├── public/                  ← public-app feature components
│   │   └── outlet/              ← outlet-page scope (menu, cart bar, detail)
│   ├── auth/  account/          ← feature-scoped
│   ├── admin/ superadmin/ kds/  ← portal-scoped
│   └── global/                  ← app-wide overlays (toasters, etc.)
├── hooks/
│   └── use-auth.ts              ← client session hook (see §7)
├── lib/
│   ├── auth.ts                  ← better-auth server instance
│   ├── auth-client.ts           ← better-auth React client
│   ├── public-api.ts            ← server-side fetchers for public data
│   ├── protected-api.ts         ← authorized server fetch helper
│   ├── api/client.ts            ← client-side fetch wrapper
│   ├── runtime.ts               ← per-request market config
│   ├── money.ts  utils.ts       ← formatters + cn()
├── providers/query-provider.tsx
├── services/                    ← portal-scoped service layer (e.g. superadmin)
├── stores/                      ← Zustand stores (cart, checkout, preferences)
├── middleware.ts                ← edge auth gate (see §7)
└── components.json              ← shadcn registry config
```

**Rule**: a component lives at the narrowest scope it is used from. Promote
to `components/shared/` only when a second caller needs it.

---

## 4. Design System

Tokens live in `app/globals.css`. **Always use tokens**, never hardcoded
hex values in components.

- Colors: `bg-primary`, `text-primary`, `bg-surface-warm`,
  `bg-surface-cool`, `border-border`, `bg-muted`, `text-muted-foreground`.
- Radius: `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`.
- Shadows: `shadow-xs`…`shadow-lg` (defined in globals).
- Font: `font-sans` (Plus Jakarta Sans, loaded in `app/layout.tsx`).

The `/dev/design-system` page is a live reference. Open it while building
new components to keep visual language consistent.

If you need a hex that is not in the token set, **add a token** in
`globals.css` rather than scattering magic numbers.

### 4.1 Role-scoped theming

Different audiences get different chrome, same shadcn primitives.

| Role | `data-role` | Source of tokens |
| --- | --- | --- |
| Public storefront / user | *(none — uses `:root`)* | default block in `globals.css` |
| Superadmin | `superadmin` | `[data-role="superadmin"]` block |
| Admin | *(pending)* | add `[data-role="admin"]` block when needed |
| KDS | *(pending)* | add `[data-role="kds"]` block when needed |

**Mechanism** — a per-role `layout.tsx` wraps `children` in
`<div data-role="…">`. The CSS block under that selector overrides token
values (`--primary`, `--sidebar`, etc.). shadcn primitives already read
`var(--*)`, so they re-skin automatically. No component changes needed.

**To add a new role theme:**

1. Add a new `[data-role="<name>"] { … }` block to `globals.css` — override
   only the tokens that differ from `:root`.
2. Create `app/(protected)/<role>/layout.tsx` that wraps `children` in
   `<div data-role="<name>" className="min-h-screen bg-background text-foreground">`.
3. Build the page with token classes (`bg-sidebar`, `bg-card`,
   `text-primary`, `bg-surface-warm`, etc.). Never hardcode hex.

Every token consumed must also be mapped under `@theme inline` (top of
`globals.css`) — that's what makes `bg-<token>` a real Tailwind class.

---

## 5. Components

### 5.1 File + API conventions

- **File names**: `kebab-case.tsx`.
- **Components**: `PascalCase`.
- **Props type**: `type ComponentNameProps = { … }` (prefer `type` over
  `interface` unless extending).
- **Client components**: first line `"use client"`. Otherwise assume
  server. Default to server components — only opt in to client when the
  file needs state, effects, browser APIs, or event handlers.
- **Icons**: lucide-react only. Size via Tailwind (`size-4`, `size-5`).
- **Class merging**: use `cn()` from `lib/utils.ts`.
- **Money**: format with `formatMoney(priceMinor, currency, locale)` from
  `lib/money.ts`. Never divide minor units inline.

### 5.2 When to use each tier

| Tier | When |
| --- | --- |
| `components/ui/` | shadcn primitive. Add via `shadcn` skill. Keep as close to generated as possible. |
| `components/shared/` | Cross-feature building block (cards, badges, steppers). Prop-driven, no hook-level data dependencies. |
| `components/<feature>/` | Page or flow specific. May read context/stores directly. |

### 5.3 Recipe — add a new shared component

1. Invoke the `frontend-design` skill if the component is visually novel
   (hero, dashboard tile, distinctive card). Skip for trivial wrappers.
2. Create `components/shared/<name>.tsx` as a client or server component
   (default server unless state is needed).
3. Export the component and its `Props` type.
4. If it should appear in the style guide, add a preview block to
   `app/dev/design-system/page.tsx`.
5. Add the import to `components/shared/index.ts` barrel.

### 5.4 Recipe — add a shadcn primitive

Use the `shadcn` skill. Do not hand-roll primitives that shadcn provides.
After install, the file lands in `components/ui/`; small tweaks (variants,
sizes) are expected and fine to commit.

---

## 6. Routing & Pages

### 6.1 Route groups

- `(public)` — unauthenticated storefront.
- `(protected)` — portals that require session (admin, superadmin).
- `(apis)` — route handlers (`app/(apis)/api/**`).
- `dev/` and `kds/` — internal tools, not behind `(public)` layout.

### 6.2 Recipe — add a new page

1. Pick the correct group. Add `app/<group>/<segment>/page.tsx`.
2. Default to a **server component**. Fetch data with the appropriate
   server helper (§8.1).
3. If the page needs session, either:
   - Rely on `middleware.ts` (already gates `/account`, `/orders/*`), **and**
   - Re-check with `auth.api.getSession({ headers })` inside the page —
     middleware is optimistic only (§7).
4. Break the page into feature components under
   `components/<feature>/` as it grows past ~150 lines.
5. Keep page components thin: fetch + compose, no business logic.

---

## 7. Authentication

better-auth owns sessions. There are three surfaces:

### 7.1 Server components — source of truth

```ts
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

const session = await auth.api.getSession({ headers: await headers() });
if (!session) redirect("/login");
```

Always do this in pages/layouts that require auth. Middleware is not a
security boundary.

### 7.2 Middleware — optimistic redirect

`middleware.ts` uses `getSessionCookie()` to check cookie presence and
redirects to `/login?next=<path>` when absent. Matcher currently covers
`/account/:path*` and `/orders/:path*`. To protect a new route, **add it
to the matcher** and still call `auth.api.getSession()` inside the page.

### 7.3 Client components — `useAuth()`

```tsx
"use client";
import { useAuth } from "@/hooks/use-auth";

const { user, isAuthenticated, isPending, signOut } = useAuth();
```

Use this for UI affordances (show/hide a login button, avatar, etc.),
never for gating data access — data gating lives on the server.

---

## 8. Data Fetching

Three layers. Pick the one that matches where the code runs.

### 8.1 Server components → `lib/public-api.ts` or `lib/protected-api.ts`

- `public-api.ts` exposes typed fetchers for unauthenticated data
  (outlets, menus). Uses `getRequestRuntimeConfig()` for the market.
- `protected-api.ts::fetchAuthorizedApi({ path, schema })` forwards the
  request's cookies and returns a tagged union
  (`{ status: "ok" | "unauthenticated" | "forbidden" | "error" }`).
  Always pass a Zod schema.

These run on the server, benefit from Next.js caching, and never ship
secrets to the browser. **Prefer them.**

### 8.2 Client components → TanStack Query

When a component genuinely needs live, interactive fetching (filters,
infinite scroll, polling, mutations), use React Query:

```tsx
"use client";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { outletMenuSchema } from "@repo/shared";

export function useOutletMenu(code: string) {
  return useQuery({
    queryKey: ["outlet-menu", code],
    queryFn: () => apiClient.get(`/outlets/${code}/menu`, outletMenuSchema),
  });
}
```

**Conventions**:

- Query keys: `[<resource>, ...params]` — lowercase-kebab resource names.
- Always validate with Zod at the boundary.
- Co-locate hooks with the feature (`components/<feature>/hooks/`) or
  under `lib/queries/` if cross-feature.
- Mutations: `useMutation` + invalidate via `queryClient.invalidateQueries`.

### 8.3 Recipe — add a new API hook

1. Add/confirm the Zod schema in `@repo/shared`.
2. Add the typed fetcher to `lib/public-api.ts` (server) or create a
   `useX()` query hook (client).
3. If consumed from a server page, import the fetcher directly — no
   wrapper hook needed.
4. If consumed from a client component, wrap in `useQuery`/`useMutation`
   and export from the feature folder.

---

## 9. State Management

### 9.1 Rules of thumb

| Kind of state | Home |
| --- | --- |
| Server data (fetched from API) | TanStack Query cache |
| Form state | `react-hook-form` |
| URL / router state | `useSearchParams`, route params |
| Cart | `useCartStore` (Zustand, persisted) |
| Checkout session | `useCheckoutStore` (Zustand, in-memory) |
| User prefs (diet, address, recents) | `usePreferencesStore` (Zustand, persisted) |
| Component-local | `useState` |

**Do not mirror server data in Zustand.** If it came from an API, it
lives in React Query.

### 9.2 Cart ownership

`stores/cart.ts` is the **single source of truth** for cart state. All
consumers read/write through `useCartStore` or its selector hooks
(`useCartItems`, `useCartItemCount`, `useCartSubtotalMinor`,
`useCartOutlet`).

- `items`, `outletCode`, `outletName` are persisted to `localStorage`
  under key `dk-cart`.
- `sheetOpen` and `lastAddedItem` are session-only.
- Switching outlets replaces the cart (single-outlet checkout rule).
- Checkout is the only place where cart state syncs to the server — on
  submit, the `POST /orders` mutation sends items; on success, call
  `clearCart()`. Do not sync during add/remove.

### 9.3 Using the store

```tsx
// Prefer narrow selectors over destructuring the whole store.
const items = useCartStore((s) => s.items);
const addItem = useCartStore((s) => s.addItem);
const itemCount = useCartItemCount();
```

Destructuring the entire store subscribes the component to every state
change. Selectors keep re-renders targeted.

---

## 10. Skills — when to invoke

The Claude Code harness exposes skills that accelerate frontend work.
Invoke them when the task matches:

- **`shadcn`** — adding, upgrading, or debugging shadcn/ui components
  (anything under `components/ui/`). Also for `components.json` changes,
  registry setup, or "add a Dialog / Combobox / DataTable". Do not
  hand-write these primitives.
- **`frontend-design`** — creating distinctive, production-grade visual
  surfaces (landing pages, hero sections, marketing cards, dashboards).
  Use when design quality matters, skip for trivial layout work.
- **`theme-factory`** — only if the user explicitly asks to re-theme an
  artifact. We already have a design system; don't re-theme by default.
- **`database-schema-visualizer`** — not a frontend concern; skip.

If uncertain, lean toward invoking `shadcn` for primitives and
`frontend-design` for anything user-facing and novel.

---

## 11. Naming Cheat Sheet

| Thing | Convention | Example |
| --- | --- | --- |
| Files | kebab-case | `menu-item-card.tsx` |
| Components | PascalCase | `MenuItemCard` |
| Hooks | `useX` | `useOutletMenu`, `useAuth` |
| Stores | `useXStore` | `useCartStore` |
| Zod schemas | `xSchema` | `outletMenuSchema` |
| Query keys | kebab-case strings | `["outlet-menu", code]` |
| Route segments | kebab-case | `/outlets/[outletCode]` |
| Env vars | SCREAMING_SNAKE | `NEXT_PUBLIC_APP_URL` |
| CSS tokens | `--kebab-case` | `--surface-warm` |

---

## 12. Don'ts

- **Don't** hardcode colors — use tokens (§4).
- **Don't** hand-write shadcn primitives — use the `shadcn` skill.
- **Don't** mirror server data in Zustand (§9.1).
- **Don't** gate data access with middleware alone — always re-check in
  the server component (§7).
- **Don't** add `.js` extensions to imports (see `docs/module-resolution.md`).
- **Don't** divide `priceMinor` by 100 — use `formatMoney`.
- **Don't** add a new `Provider` when a Zustand store will do.
- **Don't** create parallel feature directories (e.g., two cart
  implementations). One owner per concern — extend, don't fork.

---

## 13. Quick References

- Design tokens: `apps/web/app/globals.css`
- shadcn config: `apps/web/components.json`
- Cart store: `apps/web/stores/cart.ts`
- Auth server: `apps/web/lib/auth.ts`
- Auth client hook: `apps/web/hooks/use-auth.ts`
- Edge auth gate: `apps/web/middleware.ts`
- Design-system page: `apps/web/app/dev/design-system/page.tsx`
