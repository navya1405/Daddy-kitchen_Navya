import { getAppRuntimeConfig, type MarketRuntimeConfig } from "@repo/config";
import type { Request, Response, NextFunction } from "express";

function readMarketOverride(
  request: Request,
): MarketRuntimeConfig["market"] | null {
  const headerValue = request.headers["x-dk-market"];
  const marketValue = Array.isArray(headerValue) ? headerValue[0] : headerValue;

  if (marketValue === "UK" || marketValue === "IN") {
    return marketValue;
  }

  return null;
}

export type RequestContext = ReturnType<typeof getAppRuntimeConfig> & {
  requestId: string;
};

export function requestContextMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const requestId = req.id ?? crypto.randomUUID();
  req.context = {
    ...getAppRuntimeConfig({
      host: req.headers.host ?? null,
      market: readMarketOverride(req),
    }),
    requestId,
  };
  req.requestLogger = req.requestLogger.child({
    market: req.context.market.market,
  });
  next();
}
