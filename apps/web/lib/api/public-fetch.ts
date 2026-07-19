import { apiErrorSchema } from "@repo/shared";
import { z } from "zod";

import type { ClientRuntime } from "@/providers/runtime-provider";

export class PublicApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: Array<Record<string, unknown>>,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

type RequestOptions<T> = {
  runtime: Pick<ClientRuntime, "apiUrl" | "apiBasePath" | "market">;
  path: string;
  schema: z.ZodType<T>;
  method?: "GET" | "POST";
  body?: unknown;
  headers?: Record<string, string>;
  cache?: RequestCache;
  signal?: AbortSignal;
};

export async function requestPublicApi<T>(
  options: RequestOptions<T>,
): Promise<T> {
  const {
    runtime,
    path,
    schema,
    method = "GET",
    body,
    headers,
    cache,
    signal,
  } = options;
  const apiUrl = new URL(`${runtime.apiBasePath}${path}`, runtime.apiUrl);

  const response = await fetch(apiUrl, {
    method,
    cache,
    signal,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "x-dk-market": runtime.market,
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => null)) as unknown;

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(payload);
    const message = parsedError.success
      ? parsedError.data.error.message
      : `Request to ${path} failed with status ${response.status}`;
    const code = parsedError.success ? parsedError.data.error.code : undefined;
    const details = parsedError.success
      ? parsedError.data.error.details
      : undefined;
    throw new PublicApiError(message, response.status, code, details);
  }

  const parsed = schema.safeParse((payload as { data?: unknown })?.data);
  if (!parsed.success) {
    throw new PublicApiError(
      `Invalid response shape for ${path}`,
      response.status,
    );
  }
  return parsed.data;
}
