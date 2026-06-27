import { readEnv } from "@repo/config";

import type { RequestContext } from "@/middleware/request-context.js";
import { logger } from "@/lib/logger.js";

const REVALIDATE_PATH = "/internal/revalidate";
const REQUEST_TIMEOUT_MS = 3_000;

/**
 * Fire-and-forget call to the market's web app to bust on-demand cache tags
 * after a public-facing mutation. Never throws and never blocks the API
 * response: failures are logged and swallowed so a cache miss is the worst
 * outcome, not a failed admin request.
 */
export function triggerPublicRevalidation(
  context: RequestContext,
  tags: string[],
): void {
  if (tags.length === 0) return;

  const env = readEnv();
  // Prefer the in-network web URL (e.g. http://web:3000 in Compose) so the
  // call never has to hairpin out to the host's own public IP. Fall back to
  // the market public URL for local dev where there is a single web server.
  const base = env.INTERNAL_WEB_URL ?? context.market.publicUrl;
  const target = new URL(REVALIDATE_PATH, base);

  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-dk-market": context.market.market,
  };
  if (env.REVALIDATE_SECRET) {
    headers["x-revalidate-secret"] = env.REVALIDATE_SECRET;
  }

  void fetch(target, {
    method: "POST",
    headers,
    body: JSON.stringify({ tags }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
    .then((response) => {
      if (!response.ok) {
        logger.warn(
          { event: "public_revalidate_failed", status: response.status, tags },
          "Public cache revalidation returned a non-2xx response",
        );
      }
    })
    .catch((error: unknown) => {
      logger.warn(
        { event: "public_revalidate_error", err: error, tags },
        "Public cache revalidation request failed",
      );
    });
}
