"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  PublicCatalogHomeDtoSchema,
  PublicCheckoutQuoteDtoSchema,
  PublicPaymentIntentDtoSchema,
  PublicOnlineOrderPaymentStatusDtoSchema,
  PublicOrderCreateDtoSchema,
  PublicOrderDetailDtoSchema,
  PublicCartValidationDtoSchema,
  PublicMenuItemDtoSchema,
  PublicPreorderHomeDtoSchema,
  type PublicOrderDetailDto,
  type PublicCheckoutQuoteDto,
  type PublicCheckoutQuoteRequest,
  type PublicPaymentIntentDto,
  type PublicOnlineOrderPaymentIntentRequest,
  type PublicOnlineOrderPaymentStatusDto,
  type PublicPaymentIntentRequest,
  type PublicOrderCreateDto,
  type PublicOrderCreateRequest,
  type PublicCartValidateRequest,
  type PublicCartValidationDto,
  type PublicMenuItemDto,
} from "@repo/shared";
import { z } from "zod";

import { requestPublicApi } from "@/lib/api/public-fetch";
import { useRuntime } from "@/providers/runtime-provider";
import { accountSavedAddressesKey } from "@/hooks/account/use-saved-addresses";

const menuItemListSchema = z.array(PublicMenuItemDtoSchema);

type PublicCatalogModeParams = {
  orderTiming?: "instant" | "pre_order";
  fulfillmentType?: "delivery" | "pickup" | "walk_in";
  date?: string | null;
  slot?: string | null;
  preOrderMode?: "advance" | "pay_later" | null;
};

function buildCatalogSearch(params: PublicCatalogModeParams) {
  const orderTiming = params.orderTiming ?? "instant";
  const fulfillmentType =
    params.fulfillmentType ??
    (orderTiming === "instant" ? "delivery" : undefined);
  const search = new URLSearchParams();
  if (orderTiming === "instant" && fulfillmentType === "delivery") {
    search.set("mode", "delivery");
  } else if (orderTiming === "instant" && fulfillmentType === "pickup") {
    search.set("mode", "takeaway");
  } else {
    search.set("orderTiming", orderTiming);
    if (fulfillmentType) search.set("fulfillmentType", fulfillmentType);
  }
  if (params.date) search.set("date", params.date);
  return search;
}

function buildPreorderSearch(params: PublicCatalogModeParams) {
  const search = new URLSearchParams();
  if (params.date) search.set("date", params.date);
  if (params.slot) search.set("slot", params.slot);
  if (params.preOrderMode) search.set("preOrderMode", params.preOrderMode);
  return search;
}

export function usePublicOutletKitchens(params: {
  outletCode: string | null;
  mode: PublicCatalogModeParams;
}) {
  const runtime = useRuntime();
  const isPreorder = params.mode.orderTiming === "pre_order";

  return useQuery({
    enabled: Boolean(params.outletCode),
    queryKey: [
      "public",
      "outlet-kitchens",
      runtime.market,
      params.outletCode,
      params.mode.orderTiming ?? "instant",
      params.mode.fulfillmentType ?? "delivery",
      params.mode.date ?? "none",
      params.mode.slot ?? "none",
      params.mode.preOrderMode ?? "none",
    ],
    staleTime: 5 * 60 * 1000,
    queryFn: async ({ signal }) => {
      if (isPreorder) {
        const search = buildPreorderSearch(params.mode);
        const data = await requestPublicApi({
          runtime,
          path: `/preorder/outlets/${encodeURIComponent(params.outletCode!)}/home${search.toString() ? `?${search.toString()}` : ""}`,
          schema: PublicPreorderHomeDtoSchema,
          signal,
        });
        return {
          kitchens: data.kitchens,
          outletName: data.outlet.name,
        };
      }

      const search = buildCatalogSearch(params.mode);
      const data = await requestPublicApi({
        runtime,
        path: `/catalog/outlets/${encodeURIComponent(params.outletCode!)}/home?${search.toString()}`,
        schema: PublicCatalogHomeDtoSchema,
        signal,
      });
      return {
        kitchens: data.kitchens,
        outletName: data.outlet.name,
      };
    },
    select: (data) => ({
      slugById: new Map(data.kitchens.map((kitchen) => [kitchen.id, kitchen.slug])),
      nameById: new Map(data.kitchens.map((kitchen) => [kitchen.id, kitchen.name])),
      outletName: data.outletName,
    }),
  });
}

export function usePublicCatalogSearch(params: {
  outletCode: string | null;
  query: string;
  mode: PublicCatalogModeParams;
}) {
  const runtime = useRuntime();
  const trimmed = params.query.trim();

  return useQuery<PublicMenuItemDto[]>({
    enabled: Boolean(params.outletCode) && trimmed.length >= 2,
    queryKey: [
      "public",
      "catalog-search",
      runtime.market,
      params.outletCode,
      params.mode.orderTiming ?? "instant",
      params.mode.fulfillmentType ?? "delivery",
      params.mode.date ?? "none",
      params.mode.slot ?? "none",
      params.mode.preOrderMode ?? "none",
      trimmed,
    ],
    staleTime: 60 * 1000,
    queryFn: ({ signal }) => {
      const isPreorder = params.mode.orderTiming === "pre_order";
      const search = isPreorder
        ? buildPreorderSearch(params.mode)
        : buildCatalogSearch(params.mode);
      search.set("q", trimmed);

      return requestPublicApi({
        runtime,
        path: isPreorder
          ? `/preorder/outlets/${encodeURIComponent(params.outletCode!)}/search?${search.toString()}`
          : `/catalog/outlets/${encodeURIComponent(params.outletCode!)}/search?${search.toString()}`,
        schema: menuItemListSchema,
        signal,
      });
    },
  });
}

export function usePublicMenuItem(params: {
  outletCode: string;
  kitchenId: string | null;
  slug: string | null;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = Boolean(params.enabled && params.kitchenId && params.slug);

  return useQuery<PublicMenuItemDto>({
    enabled,
    queryKey: [
      "public",
      "menu-item",
      runtime.market,
      params.outletCode,
      params.kitchenId,
      params.slug,
    ],
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/catalog/outlets/${encodeURIComponent(params.outletCode)}/kitchens/${encodeURIComponent(params.kitchenId!)}/menu-items/${encodeURIComponent(params.slug!)}`,
        schema: PublicMenuItemDtoSchema,
        signal,
      }),
  });
}

export function usePublicCartValidation(params: {
  outletCode: string;
  body: PublicCartValidateRequest;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = Boolean(params.enabled);

  return useQuery<PublicCartValidationDto>({
    enabled,
    queryKey: [
      "public",
      "cart-validation",
      runtime.market,
      params.outletCode,
      params.body.orderTiming,
      params.body.fulfillmentType ?? "none",
      params.body.date ?? "none",
      params.body.slot ?? "none",
      params.body.preOrderMode ?? "none",
      params.body.items.map((item) => [
        item.menuItemId,
        item.preOrderSlotItemId ?? null,
        item.quantity,
        item.note ?? null,
      ]),
    ],
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/catalog/outlets/${encodeURIComponent(params.outletCode)}/cart/validate`,
        schema: PublicCartValidationDtoSchema,
        method: "POST",
        body: params.body,
        signal,
      }),
  });
}

export function usePublicCheckoutQuote(params: {
  body: PublicCheckoutQuoteRequest;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = Boolean(params.enabled);

  return useQuery<PublicCheckoutQuoteDto>({
    enabled,
    placeholderData: keepPreviousData,
    queryKey: [
      "public",
      "checkout-quote",
      runtime.market,
      params.body.outletCode,
      params.body.orderTiming,
      params.body.fulfillmentType,
      params.body.preOrderSlotId ?? "none",
      params.body.preOrderSlotItemId ?? "none",
      params.body.preOrderMode ?? "none",
      params.body.fulfillmentDate ?? "none",
      params.body.customer?.name ?? "none",
      params.body.customer?.phone ?? "none",
      params.body.customer?.email ?? "none",
      params.body.deliveryAddress?.line1 ?? "none",
      params.body.deliveryAddress?.line2 ?? "none",
      params.body.deliveryAddress?.city ?? "none",
      params.body.deliveryAddress?.postalCode ?? "none",
      params.body.deliveryAddress?.instructions ?? "none",
      params.body.savedAddressId ?? "none",
      params.body.latitude ?? "none",
      params.body.longitude ?? "none",
      params.body.donationMinor ?? 0,
      params.body.couponCode ?? "none",
      params.body.giftCardCode ?? "none",
      params.body.giftCardCodes ?? [],
      params.body.items.map((item) => [
        item.menuItemId,
        item.preOrderSlotItemId ?? null,
        item.quantity,
        item.note ?? null,
      ]),
    ],
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: "/checkout/quote",
        schema: PublicCheckoutQuoteDtoSchema,
        method: "POST",
        body: params.body,
        signal,
      }),
  });
}

/**
 * Fetches a customer-facing order status.
 */
export function usePublicOrderStatus(params: {
  orderPublicId: string | null;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = (params.enabled ?? true) && Boolean(params.orderPublicId);

  return useQuery<PublicOrderDetailDto>({
    enabled,
    queryKey: ["public", "order-status", runtime.market, params.orderPublicId],
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/orders/${encodeURIComponent(params.orderPublicId!)}`,
        schema: PublicOrderDetailDtoSchema,
        signal,
      }),
  });
}

export function usePublicOrderCreate() {
  const runtime = useRuntime();
  const queryClient = useQueryClient();

  return useMutation<
    PublicOrderCreateDto,
    Error,
    { body: PublicOrderCreateRequest; idempotencyKey: string }
  >({
    mutationFn: ({ body, idempotencyKey }) =>
      requestPublicApi({
        runtime,
        path: "/orders",
        schema: PublicOrderCreateDtoSchema,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: accountSavedAddressesKey(runtime.market),
      });
    },
  });
}

export function usePublicPaymentIntentCreate() {
  const runtime = useRuntime();

  return useMutation<
    PublicPaymentIntentDto,
    Error,
    { body: PublicPaymentIntentRequest; idempotencyKey: string }
  >({
    mutationFn: ({ body, idempotencyKey }) =>
      requestPublicApi({
        runtime,
        path: "/payment/intent",
        schema: PublicPaymentIntentDtoSchema,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
  });
}

export function usePublicOnlineOrderPaymentIntentCreate() {
  const runtime = useRuntime();

  return useMutation<
    PublicPaymentIntentDto,
    Error,
    { body: PublicOnlineOrderPaymentIntentRequest; idempotencyKey: string }
  >({
    mutationFn: ({ body, idempotencyKey }) =>
      requestPublicApi({
        runtime,
        path: "/payment/online-order-intent",
        schema: PublicPaymentIntentDtoSchema,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
  });
}

export function usePublicOnlineOrderPaymentStatus(params: {
  paymentId: string | null;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = (params.enabled ?? true) && Boolean(params.paymentId);

  return useQuery<PublicOnlineOrderPaymentStatusDto>({
    enabled,
    queryKey: ["public", "online-order-payment", runtime.market, params.paymentId],
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/payment/online-order-intent/${encodeURIComponent(
          params.paymentId!,
        )}`,
        schema: PublicOnlineOrderPaymentStatusDtoSchema,
        signal,
      }),
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? 2500 : false,
  });
}

// Re-attempt a failed online payment. Returns a fresh intent (new paymentId +
// clientSecret) built from the original checkout snapshot.
export function usePublicOnlineOrderPaymentRetry() {
  const runtime = useRuntime();

  return useMutation<
    PublicPaymentIntentDto,
    Error,
    { paymentId: string; idempotencyKey: string }
  >({
    mutationFn: ({ paymentId, idempotencyKey }) =>
      requestPublicApi({
        runtime,
        path: `/payment/online-order-intent/${encodeURIComponent(
          paymentId,
        )}/retry`,
        schema: PublicPaymentIntentDtoSchema,
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
      }),
  });
}

// Abandon a failed online payment and place the order as a handoff payment
// (cash on delivery / pay at pickup) instead.
export function usePublicOnlineOrderPlaceAsHandoff() {
  const runtime = useRuntime();

  return useMutation<PublicOrderCreateDto, Error, { paymentId: string }>({
    mutationFn: ({ paymentId }) =>
      requestPublicApi({
        runtime,
        path: `/payment/online-order-intent/${encodeURIComponent(
          paymentId,
        )}/place-as-handoff`,
        schema: PublicOrderCreateDtoSchema,
        method: "POST",
      }),
  });
}
