import rateLimit from "express-rate-limit";

const healthCheckPaths = new Set(["/livez", "/readyz", "/health"]);

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (request) => healthCheckPaths.has(request.path),
});
