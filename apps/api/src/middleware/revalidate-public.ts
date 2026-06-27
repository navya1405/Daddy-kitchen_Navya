import type { Request, Response, NextFunction } from "express";

import { triggerPublicRevalidation } from "@/lib/revalidate.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Mounts on an admin sub-router so that every successful mutating request
 * (non-GET, 2xx) busts the given public cache tags on the market's web app.
 *
 * Safe methods are ignored, so it can sit at the top of a router without
 * affecting read endpoints. Revalidation runs on response `finish` and is
 * fire-and-forget, so it never delays or fails the admin request.
 */
export function revalidatePublicCacheOnMutation(tags: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!SAFE_METHODS.has(req.method)) {
      res.on("finish", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          triggerPublicRevalidation(req.context, tags);
        }
      });
    }
    next();
  };
}
