"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import {
  PublicOutletMetadataDtoSchema,
  type PublicOutletMetadataDto,
} from "@repo/shared";

import { requestPublicApi } from "@/lib/api/public-fetch";
import { useRuntime } from "@/providers/runtime-provider";

const outletListSchema = z.array(PublicOutletMetadataDtoSchema);

export function useOutlets() {
  const runtime = useRuntime();

  return useQuery<PublicOutletMetadataDto[]>({
    queryKey: ["public", "outlets", runtime.market],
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
    queryFn: ({ signal }) =>
      requestPublicApi({
        runtime,
        path: `/metadata/outlets/${encodeURIComponent(code!)}`,
        schema: PublicOutletMetadataDtoSchema,
        signal,
      }),
  });
}
