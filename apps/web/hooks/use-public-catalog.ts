"use client";

import { useQuery } from "@tanstack/react-query";
import {
  PublicCartValidationDtoSchema,
  PublicMenuItemDtoSchema,
  PublicPreOrderSlotDtoSchema,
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
