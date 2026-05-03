"use client";

import { useMutation } from "@tanstack/react-query";

import {
  PublicServiceabilityResultDtoSchema,
  type PublicServiceabilityRequest,
  type PublicServiceabilityResultDto,
} from "@repo/shared";

import { requestPublicApi } from "@/lib/api/public-fetch";
import { useRuntime } from "@/providers/runtime-provider";

export function useServiceability() {
  const runtime = useRuntime();

  return useMutation<
    PublicServiceabilityResultDto,
    Error,
    PublicServiceabilityRequest
  >({
    mutationFn: (body) =>
      requestPublicApi({
        runtime,
        path: "/serviceability",
        method: "POST",
        body,
        schema: PublicServiceabilityResultDtoSchema,
      }),
  });
}
