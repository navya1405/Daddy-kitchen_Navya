"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  PublicCheckoutQuoteDtoSchema,
  PublicOrderCreateDtoSchema,
  PublicCartValidationDtoSchema,
  PublicMenuItemDtoSchema,
  PublicPreOrderSlotDtoSchema,
  type PublicCheckoutQuoteDto,
  type PublicCheckoutQuoteRequest,
  type PublicOrderCreateDto,
  type PublicOrderCreateRequest,
  type PublicCartValidateRequest,
  type PublicCartValidationDto,
  type PublicMenuItemDto,
  type PublicPreOrderSlotDto,
} from "@repo/shared";
import { z } from "zod";

import { requestPublicApi } from "@/lib/api/public-fetch";
import { useRuntime } from "@/providers/runtime-provider";

const preOrderSlotListSchema = z.array(PublicPreOrderSlotDtoSchema);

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

export function usePublicPreOrderSlots(params: {
  outletCode: string;
  date: string | null;
  kitchenId?: string;
  enabled?: boolean;
}) {
  const runtime = useRuntime();
  const enabled = Boolean(params.enabled && params.date);

  return useQuery<PublicPreOrderSlotDto[]>({
    enabled,
    queryKey: [
      "public",
      "pre-order-slots",
      runtime.market,
      params.outletCode,
      params.kitchenId ?? "all",
      params.date,
    ],
    queryFn: ({ signal }) => {
      const search = new URLSearchParams();
      if (params.date) search.set("date", params.date);
      if (params.kitchenId) search.set("kitchenId", params.kitchenId);

      return requestPublicApi({
        runtime,
        path: `/catalog/outlets/${encodeURIComponent(params.outletCode)}/pre-order-slots?${search.toString()}`,
        schema: preOrderSlotListSchema,
        signal,
      });
    },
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
      params.body.items.map((item) => [item.menuItemId, item.quantity, item.note ?? null]),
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
    queryKey: [
      "public",
      "checkout-quote",
      runtime.market,
      params.body.outletCode,
      params.body.fulfillmentType,
      params.body.customer.name,
      params.body.customer.phone,
      params.body.customer.email,
      params.body.deliveryAddress?.line1 ?? "none",
      params.body.deliveryAddress?.line2 ?? "none",
      params.body.deliveryAddress?.city ?? "none",
      params.body.deliveryAddress?.postalCode ?? "none",
      params.body.deliveryAddress?.instructions ?? "none",
      params.body.latitude ?? "none",
      params.body.longitude ?? "none",
      params.body.items.map((item) => [item.menuItemId, item.quantity, item.note ?? null]),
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

export function usePublicOrderCreate() {
  const runtime = useRuntime();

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
  });
}
