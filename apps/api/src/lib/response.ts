import { createApiSuccess } from "@repo/shared";
import type { Response } from "express";

type PublicCacheOptions = {
  maxAgeSeconds: number;
  staleWhileRevalidateSeconds?: number;
  tags?: string[];
};

export function setPublicCacheHeaders(
  response: Response,
  options: PublicCacheOptions,
) {
  const directives = [
    "public",
    `max-age=${options.maxAgeSeconds}`,
    `s-maxage=${options.maxAgeSeconds}`,
  ];

  if (options.staleWhileRevalidateSeconds) {
    directives.push(
      `stale-while-revalidate=${options.staleWhileRevalidateSeconds}`,
    );
  }

  response.setHeader("Cache-Control", directives.join(", "));
  if (options.tags?.length) {
    response.setHeader("x-dk-cache-tags", options.tags.join(","));
  }
  response.vary("x-dk-market");
}

export function sendSuccess<T>(
  response: Response,
  data: T,
  options?: {
    statusCode?: number;
    meta?: Record<string, unknown>;
  },
) {
  const statusCode = options?.statusCode ?? 200;
  return response
    .status(statusCode)
    .json(createApiSuccess(data, options?.meta));
}
