import type { z } from "zod";

import { apiErrorSchema } from "@repo/shared";
import { headers } from "next/headers";

import { getRequestRuntimeConfig } from "./runtime";

type AuthorizedFetchResult<T> =
  | { status: "ok"; data: T }
  | { status: "unauthenticated" | "forbidden" | "error"; message: string };

export async function fetchAuthorizedApi<T>(options: {
  path: string;
  schema: z.ZodType<T>;
}): Promise<AuthorizedFetchResult<T>> {
  try {
    const runtime = await getRequestRuntimeConfig();
    const requestHeaders = await headers();
    const apiUrl = new URL(
      `${runtime.apiBasePath}${options.path}`,
      runtime.publicApiUrl,
    );

    const response = await fetch(apiUrl, {
      method: "GET",
      cache: "no-store",
      headers: {
        cookie: requestHeaders.get("cookie") ?? "",
        "x-dk-market": runtime.market.market,
      },
    });

    const payload = (await response.json()) as unknown;

    if (!response.ok) {
      const parsedError = apiErrorSchema.safeParse(payload);
      const message = parsedError.success
        ? parsedError.data.error.message
        : "Unable to load protected data.";

      if (response.status === 401) {
        return { status: "unauthenticated", message };
      }

      if (response.status === 403) {
        return { status: "forbidden", message };
      }

      return { status: "error", message };
    }

    const wrappedData = options.schema.safeParse(
      (payload as { data?: unknown }).data,
    );

    if (!wrappedData.success) {
      return {
        status: "error",
        message: "Protected API response did not match the expected contract.",
      };
    }

    return {
      status: "ok",
      data: wrappedData.data,
    };
  } catch {
    return {
      status: "error",
      message:
        "Can't reach the API right now. Check that the backend is running and try again.",
    };
  }
}
