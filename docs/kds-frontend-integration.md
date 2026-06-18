# KDS Frontend Integration Plan

Plan for wiring `apps/web/components/kds/**` and `apps/web/app/(protected)/kds/**`
to the unprotected KDS backend at `POST/GET /api/v1/kds/...`.

This is API-only wiring for the demo flow. No auth, no role checks, no SSE yet —
the outlet is passed from the frontend.

## Before You Start (must-read)

Read these in order. They set the constraints that everything below assumes:

- [`AGENTS.md`](../AGENTS.md) — repo-wide hard rules: import style, response
  envelope (`{ data }` / `{ error }`), money in minor units, soft-delete policy,
  auth vs authorization split, no raw Prisma in API responses, design tokens
  live in `apps/web/app/globals.css`.
- [`docs/README.md`](./README.md) — docs index.
- [`docs/frontend.md`](./frontend.md) — canonical frontend guide for
  `apps/web`. Reference this for the App Router conventions, server vs client
  components, and the existing service/hook patterns.
- [`docs/backend.md`](./backend.md) — backend architecture for `apps/api`.
  Use this to cross-check route shape and request context behavior.
- [`docs/module-resolution.md`](./module-resolution.md) — extensionless
  workspace imports, never `.js` in source-exported packages.
- [`docs/order-operations-core.md`](./order-operations-core.md) — the spec the
  KDS module implements. View semantics, transitions, pre-order rules, and the
  endpoint catalog live there.

Repo-local skills to load when working on this:

- `api-integration` at
  [`.agents/skills/api-integration/SKILL.md`](../.agents/skills/api-integration/SKILL.md)
  — the canonical integration playbook. Load this first for any wiring task.
- `frontend-component-writer` at
  [`.agents/skills/frontend-component-writer/SKILL.md`](../.agents/skills/frontend-component-writer/SKILL.md)
  — for normal screen-level changes.
- `frontend-design` at
  [`.agents/skills/frontend-design/SKILL.md`](../.agents/skills/frontend-design/SKILL.md)
  — only when the UI surface needs design judgment.
- `shadcn` at
  [`.agents/skills/shadcn/SKILL.md`](../.agents/skills/shadcn/SKILL.md) — for any
  `components/ui` work.
- `api-module-writer` at
  [`.agents/skills/api-module-writer/SKILL.md`](../.agents/skills/api-module-writer/SKILL.md)
  — only if integration uncovers a missing endpoint or contract change.

## Scope

Wire the existing KDS UI to the real KDS API:

- Kitchen screens: incoming, queue, active, pre-orders, completed.
- Counter screens: ready, pre-orders today, in-progress, history.
- Order detail screen.
- Mutations: accept, cancel, status, item status, collect-balance, handover,
  delivery-assignment, delivery-status.

Out of scope:

- Auth, role checks, outlet-from-session resolution.
- Replacing `kds-mock-data.ts` everywhere in one PR. Migrate screen by screen.
- SSE/WebSocket. Use polling for now.
- Walk-in flow. The customer order layer does not produce `walk_in` orders, so
  the `Walk-In` filter pill and `Walk-In ready` counter tab should be removed
  from the UI in a small follow-up.

## File Layout

Mirrors `services/superadmin` + `hooks/superadmin` so reviewers do not need to
learn new patterns.

```text
apps/web/
├── services/kds/
│   └── kds.service.ts              one function per HTTP call, returns typed data
├── hooks/kds/
│   ├── use-kds-list.ts             list reads with polling
│   ├── use-kds-order.ts            single order detail
│   ├── use-kds-order-actions.ts    accept / cancel / status / item status
│   ├── use-kds-counter-actions.ts  collect-balance / handover
│   └── use-kds-delivery-actions.ts assignment / delivery status
├── lib/kds/
│   ├── kds-query-keys.ts           single source for React Query keys
│   └── kds-outlet.ts               useCurrentOutletCode() helper
└── components/kds/                 existing screens, swap mock context for hooks
```

DTOs and request types already exist in `@repo/shared`:

- `KdsOrderListDto`, `KdsOrderCardDto`, `KdsOrderDetailDto`,
  `KdsOrderItemDto`, `KdsPaymentSummaryDto`, `KdsDeliveryAssignmentDto`,
  `KdsStatusLogDto`, `KdsPaymentDto`, `KdsPreOrderDto`
- Request bodies: `KdsOrderAcceptRequest`, `KdsOrderCancelRequest`,
  `KdsOrderStatusRequest`, `KdsOrderItemStatusRequest`,
  `KdsCollectBalanceRequest`, `KdsHandoverRequest`,
  `KdsDeliveryAssignmentRequest`, `KdsDeliveryStatusRequest`
- Enums: `KdsStation`, `KdsView`, `KdsOrderTiming`, `KdsPreorderState`,
  `KdsOrderItemStatus`, `KdsDeliveryStatus`, `KdsCollectBalanceMethod`

No new shared schemas are required.

## Service Module

`apps/web/services/kds/kds.service.ts` — one thin axios wrapper per endpoint,
following the [`outlets.service.ts`](../apps/web/services/superadmin/outlets.service.ts)
pattern.

```ts
import { apiClient } from "@/lib/api/client";
import type {
  ApiSuccess,
  KdsOrderListDto,
  KdsOrderDetailDto,
  KdsOrderAcceptRequest,
  KdsOrderCancelRequest,
  KdsOrderStatusRequest,
  KdsOrderItemStatusRequest,
  KdsCollectBalanceRequest,
  KdsHandoverRequest,
  KdsDeliveryAssignmentRequest,
  KdsDeliveryStatusRequest,
  KdsStation,
  KdsView,
} from "@repo/shared";

const base = (outletCode: string) => `/kds/outlets/${outletCode}`;

export type KdsListParams = {
  outletCode: string;
  station: KdsStation;
  view: KdsView;
  search?: string;
  timing?: Array<"instant" | "pre-order">;
  fulfillmentType?: Array<"delivery" | "pickup">;
  categoryIds?: string[];
};

export async function listKdsOrders(
  p: KdsListParams,
): Promise<KdsOrderListDto> {
  const res = await apiClient.get<ApiSuccess<KdsOrderListDto>>(
    `${base(p.outletCode)}/${p.station}/${p.view}`,
    {
      params: {
        search: p.search || undefined,
        timing: p.timing?.join(",") || undefined,
        fulfillmentType: p.fulfillmentType?.join(",") || undefined,
        categoryIds: p.categoryIds?.join(",") || undefined,
      },
    },
  );
  return res.data.data;
}

export async function getKdsOrder(outletCode: string, orderId: string) {
  const res = await apiClient.get<ApiSuccess<KdsOrderDetailDto>>(
    `${base(outletCode)}/orders/${orderId}`,
  );
  return res.data.data;
}

const post = <Body>(path: string, body: Body) =>
  apiClient
    .post<ApiSuccess<KdsOrderDetailDto>>(path, body)
    .then((r) => r.data.data);

export const acceptKdsOrder = (
  outletCode: string,
  orderId: string,
  body: KdsOrderAcceptRequest,
) => post(`${base(outletCode)}/orders/${orderId}/accept`, body);

export const cancelKdsOrder = (
  outletCode: string,
  orderId: string,
  body: KdsOrderCancelRequest,
) => post(`${base(outletCode)}/orders/${orderId}/cancel`, body);

export const updateKdsOrderStatus = (
  outletCode: string,
  orderId: string,
  body: KdsOrderStatusRequest,
) => post(`${base(outletCode)}/orders/${orderId}/status`, body);

export const updateKdsOrderItemStatus = (
  outletCode: string,
  orderId: string,
  itemId: string,
  body: KdsOrderItemStatusRequest,
) => post(`${base(outletCode)}/orders/${orderId}/items/${itemId}/status`, body);

export const collectKdsOrderBalance = (
  outletCode: string,
  orderId: string,
  body: KdsCollectBalanceRequest,
) => post(`${base(outletCode)}/orders/${orderId}/collect-balance`, body);

export const handoverKdsOrder = (
  outletCode: string,
  orderId: string,
  body: KdsHandoverRequest,
) => post(`${base(outletCode)}/orders/${orderId}/handover`, body);

export const setKdsDeliveryAssignment = (
  outletCode: string,
  orderId: string,
  body: KdsDeliveryAssignmentRequest,
) => post(`${base(outletCode)}/orders/${orderId}/delivery-assignment`, body);

export const updateKdsDeliveryStatus = (
  outletCode: string,
  orderId: string,
  body: KdsDeliveryStatusRequest,
) => post(`${base(outletCode)}/orders/${orderId}/delivery-status`, body);
```

## Query Keys

`apps/web/lib/kds/kds-query-keys.ts` — hierarchical so mutations can invalidate
"all lists for outlet X" in a single call.

```ts
export const kdsKeys = {
  all: ["kds"] as const,
  outlet: (code: string) => [...kdsKeys.all, code] as const,
  lists: (code: string) => [...kdsKeys.outlet(code), "list"] as const,
  list: (code: string, station: string, view: string, filters?: object) =>
    [...kdsKeys.lists(code), station, view, filters ?? {}] as const,
  orders: (code: string) => [...kdsKeys.outlet(code), "order"] as const,
  order: (code: string, id: string) => [...kdsKeys.orders(code), id] as const,
};
```

## Outlet Selection

`apps/web/lib/kds/kds-outlet.ts` — for the demo, hardcode through env, then
swap for an auth-derived resolver later. No service or hook needs to change
when the source of truth moves.

```ts
const DEMO_OUTLET_CODE = process.env.NEXT_PUBLIC_KDS_DEMO_OUTLET ?? "LON-01";

export function useCurrentOutletCode(): string {
  return DEMO_OUTLET_CODE;
}
```

## Read Hooks

`apps/web/hooks/kds/use-kds-list.ts` and `use-kds-order.ts`.

```ts
export function useKdsList(params: Omit<KdsListParams, "outletCode">) {
  const outletCode = useCurrentOutletCode();
  return useQuery({
    queryKey: kdsKeys.list(outletCode, params.station, params.view, params),
    queryFn: () => listKdsOrders({ outletCode, ...params }),
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
    staleTime: 5_000,
  });
}

export function useKdsOrder(orderId: string | undefined) {
  const outletCode = useCurrentOutletCode();
  return useQuery({
    queryKey: orderId ? kdsKeys.order(outletCode, orderId) : kdsKeys.all,
    queryFn: () => getKdsOrder(outletCode, orderId!),
    enabled: Boolean(orderId),
    refetchInterval: 15_000,
  });
}
```

Polling intervals: kitchen incoming/queue/active 10s, counter ready 10s,
pre-orders 30s, history 60s. Tune per screen if needed.

## Mutation Hooks

One hook file per concern. Each mutation invalidates the affected list keys
for the outlet plus the order detail key when it exists. Example:

```ts
export function useAcceptKdsOrder() {
  const outletCode = useCurrentOutletCode();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { orderId: string; body?: KdsOrderAcceptRequest }) =>
      acceptKdsOrder(outletCode, vars.orderId, vars.body ?? {}),
    onSuccess: (detail) => {
      qc.invalidateQueries({ queryKey: kdsKeys.lists(outletCode) });
      qc.setQueryData(kdsKeys.order(outletCode, detail.id), detail);
    },
  });
}
```

Mutation map:

| Hook                          | Endpoint                       |
| ----------------------------- | ------------------------------ |
| `useAcceptKdsOrder`           | `POST .../accept`              |
| `useCancelKdsOrder`           | `POST .../cancel`              |
| `useUpdateKdsOrderStatus`     | `POST .../status`              |
| `useUpdateKdsOrderItemStatus` | `POST .../items/{id}/status`   |
| `useCollectKdsOrderBalance`   | `POST .../collect-balance`     |
| `useHandoverKdsOrder`         | `POST .../handover`            |
| `useSetKdsDeliveryAssignment` | `POST .../delivery-assignment` |
| `useUpdateKdsDeliveryStatus`  | `POST .../delivery-status`     |

## Screen Wiring Map

| Screen / component                                             | Hook                                                                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `kds-incoming-screen.tsx`                                      | `useKdsList({ station: "kitchen", view: "incoming" })` + `useAcceptKdsOrder`, `useCancelKdsOrder`                        |
| `kds-queue-screen.tsx`                                         | `useKdsList({ station: "kitchen", view: "queue" })` + `useUpdateKdsOrderStatus("preparing")`                             |
| `kds-active-screen.tsx`                                        | `useKdsList({ station: "kitchen", view: "active" })` + `useUpdateKdsOrderItemStatus`, `useUpdateKdsOrderStatus("ready")` |
| `kds-pre-orders-screen.tsx`                                    | `useKdsList({ station: "kitchen", view: "preorders" })`                                                                  |
| `kds-completed-screen.tsx` / `kds-completed-detail-screen.tsx` | `useKdsList({ station: "kitchen", view: "completed" })`, `useKdsOrder`                                                   |
| `kds-counter-screen.tsx` — Ready now                           | `useKdsList({ station: "counter", view: "ready" })`                                                                      |
| `kds-counter-screen.tsx` — Pre-orders today                    | `useKdsList({ station: "counter", view: "preorders" })`                                                                  |
| `kds-counter-screen.tsx` — In progress                         | `useKdsList({ station: "counter", view: "in-progress" })`                                                                |
| `kds-counter-screen.tsx` — History                             | `useKdsList({ station: "counter", view: "history" })`                                                                    |
| `kds-collect-balance-dialog.tsx`                               | `useCollectKdsOrderBalance`                                                                                              |
| Counter `Hand over` / `Mark collected` buttons                 | `useHandoverKdsOrder`                                                                                                    |
| `kds-order-detail-screen.tsx`                                  | `useKdsOrder` + relevant mutation hooks                                                                                  |
| Delivery dispatch UI (after ready)                             | `useSetKdsDeliveryAssignment`, `useUpdateKdsDeliveryStatus`                                                              |

The existing `KdsWorkspaceProvider` in
[`kds-workspace-context.tsx`](../apps/web/components/kds/kds-workspace-context.tsx)
should be deleted once all screens read through hooks. Do this last so
incremental PRs stay reviewable.

## Important Behavioral Notes

- **Two-step start-prep.** The backend's `accept` moves `placed → confirmed`.
  To enter the Active screen, the client must follow up with
  `useUpdateKdsOrderStatus({ status: "preparing" })`. Either chain inside
  `onSuccess` of `useAcceptKdsOrder`, or expose a separate "Start preparing"
  control in the Queue screen.
- **Item status does not auto-promote the order.** When all items reach
  `ready`, the client must call `useUpdateKdsOrderStatus({ status: "ready" })`
  if the design wants automatic promotion. The backend keeps it explicit per
  the spec.
- **Handover requires zero balance.** `useHandoverKdsOrder` returns a 409 when
  `balanceDueMinor > 0`. The Counter UI should show the `Collect balance`
  button first and only enable `Hand over` when paid in full.
- **Counter forces `pickup`.** The list endpoint ignores the
  `fulfillmentType` query for counter station on purpose. Do not pass it.
- **Pre-order window is server-side.** Cards arrive with
  `timing`, `preorderState`, and `scheduledFor` already computed. Do not
  re-derive due-soon on the client.
- **Money is minor units.** Use `formatMoney()` from the web app when
  rendering. Do not divide by 100 ad hoc.

## Loading and Error UX

- Lists: skeleton rows on `isLoading`, inline retry button on `isError`,
  preserve previous data during background refetch.
- Mutations: optimistic state on the affected card only when latency hurts
  (Accept, Mark ready). Revert on error and toast the API message.
- Surface the backend message from `error.response.data.error.message`
  (already normalized by `apiClient`).

## Auth, Market, and Headers

- KDS routes are intentionally unprotected for now. Do not gate the hooks
  on a session.
- `apiClient` already sends `withCredentials: true` and forwards
  `x-dk-market` when set by the page. For the demo, set the header once at
  the layout level using the existing market helper from
  [`docs/frontend.md`](./frontend.md).
- When auth lands, swap `useCurrentOutletCode()` to derive from session.
  No service or hook signature changes.

## Performance and Polling

- Use `refetchInterval` per list (10–60s as above).
- Set `staleTime` to a small non-zero value to coalesce focus refetches.
- Keep one query per visible tab. Do not prefetch every counter tab on mount.
- The list endpoint is capped at 200 rows server-side. If a screen needs more
  later, pagination is a separate task.

## Removing Walk-in Surfaces

The customer order pipeline only produces `delivery` and `pickup` orders.
Update the KDS UI to match:

- Remove the `Walk-In` pill from `kds-filters.tsx`.
- Remove the `Walk-In ready` tab from `kds-counter-screen.tsx`.
- Leave the Prisma `walk_in` enum value alone; cleaning it up needs a
  migration and has no current consumer.

## Rollout Order

Small, reviewable PRs in this order:

1. Service module + query keys + outlet helper.
2. `useKdsList` and `useKdsOrder`. Wire Kitchen `Incoming` only and verify
   poll, filters, and error UX.
3. Order mutations: Accept, Cancel, Status, Item status. Wire Queue and
   Active.
4. Counter list + Collect-balance + Handover. Wire Counter `Ready now`,
   `In progress`, `History`.
5. Pre-orders tabs on both stations.
6. Order detail screen + status log/payment timeline.
7. Delivery assignment and delivery status.
8. Delete `KdsWorkspaceProvider`, `kds-mock-data.ts`, `kds-counter-mock-data.ts`.
9. Remove `Walk-In` UI surfaces.

## Verification

After each PR:

```bash
pnpm --filter @repo/web typecheck
pnpm --filter @repo/web lint
pnpm --filter @repo/api typecheck
pnpm exec turbo typecheck
```

Manual smoke per screen: list renders, polling visibly refreshes a changed
order, each button hits the right endpoint, errors show toast with API
message, balance guard blocks handover, delivery orders never appear in
Counter `Ready`.
