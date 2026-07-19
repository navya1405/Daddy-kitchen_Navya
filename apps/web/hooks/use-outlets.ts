"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import {
  PublicOutletMetadataDtoSchema,
  PublicOutletStatusDtoSchema,
  type PublicOutletMetadataDto,
  type PublicOutletStatusDto,
} from "@repo/shared";

import { requestPublicApi } from "@/lib/api/public-fetch";
import { useRuntime } from "@/providers/runtime-provider";

const outletListSchema = z.array(PublicOutletMetadataDtoSchema);

const OUTLET_METADATA_STALE_MS = 6 * 60 * 60 * 1000;
const OUTLET_METADATA_GC_MS = 24 * 60 * 60 * 1000;
const OUTLET_STATUS_STALE_MS = 60 * 1000;

export function useOutlets(
  options: {
    enabled?: boolean;
    initialData?: PublicOutletMetadataDto[];
  } = {},
) {
  const runtime = useRuntime();

  return useQuery<PublicOutletMetadataDto[]>({
    queryKey: ["public", "outlets", runtime.market],
    enabled: options.enabled ?? true,
    initialData: options.initialData,
    staleTime: OUTLET_METADATA_STALE_MS,
    gcTime: OUTLET_METADATA_GC_MS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: "/metadata/outlets",
        schema: outletListSchema,
        signal,
      }),
  });
}

export function useOutletByCode(code: string | null) {
  const runtime = useRuntime();

  return useQuery<PublicOutletMetadataDto>({
    enabled: Boolean(code),
    queryKey: ["public", "outlet", runtime.market, code],
    staleTime: OUTLET_METADATA_STALE_MS,
    gcTime: OUTLET_METADATA_GC_MS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/metadata/outlets/${encodeURIComponent(code!)}`,
        schema: PublicOutletMetadataDtoSchema,
        signal,
      }),
  });
}

export function useOutletStatus(
  code: string | null,
  options: { enabled?: boolean } = {},
) {
  const runtime = useRuntime();

  return useQuery<PublicOutletStatusDto>({
    enabled: Boolean(code) && (options.enabled ?? true),
    queryKey: ["public", "outlet-status", runtime.market, code],
    staleTime: OUTLET_STATUS_STALE_MS,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 30 * 1000,
    refetchIntervalInBackground: false,
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/metadata/outlets/${encodeURIComponent(code!)}/status`,
        schema: PublicOutletStatusDtoSchema,
        cache: "no-store",
        signal,
      }),
  });
}
