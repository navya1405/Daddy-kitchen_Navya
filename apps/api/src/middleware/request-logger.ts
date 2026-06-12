import type { NextFunction, Request, Response } from "express";

import { createRequestLogger } from "@/lib/logger.js";

const requestIdHeader = "x-request-id";

function readIncomingRequestId(request: Request) {
  const headerValue = request.headers[requestIdHeader];
  const requestId = Array.isArray(headerValue) ? headerValue[0] : headerValue;

  if (typeof requestId === "string" && requestId.trim().length > 0) {
    return requestId;
  }

  return crypto.randomUUID();
}

export function requestLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const startedAt = process.hrtime.bigint();
  const requestId = readIncomingRequestId(req);

  req.id = requestId;
  req.requestLogger = createRequestLogger({
    requestId,
    method: req.method,
    route: req.originalUrl,
  });

  res.setHeader(requestIdHeader, requestId);

  req.requestLogger.debug(
    {
      event: "request.started",
      route: req.originalUrl,
      method: req.method,
    },
    "request.started",
  );

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const event =
      res.statusCode >= 500 ? "request.failed" : "request.completed";
    const level =
      res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";

    const method = req.method.padEnd(7);
    const duration = `${durationMs.toFixed(2)}ms`.padStart(9);
    const message = `${method} ${req.originalUrl} -> ${res.statusCode} ${duration}`;

    req.requestLogger[level](
      {
        event,
        route: req.originalUrl,
        method: req.method,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        userId: req.authorization?.user.id,
        market: req.context?.market.market,
      },
      message,
    );
  });

  next();
}
