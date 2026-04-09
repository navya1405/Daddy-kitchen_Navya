import type { NextFunction, Request, Response } from "express";

import {
  createApiError,
  type StaffRole,
  type V0AuthTokenPayload,
} from "@repo/shared";

import { verifySignedToken } from "../lib/auth-token.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: V0AuthTokenPayload;
    }
  }
}

function readBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.slice("Bearer ".length).trim();
}

function reject(
  res: Response,
  code: string,
  message: string,
  status = 401,
): void {
  res.status(status).json(createApiError(code, message));
}

function enforceMarketScope(req: Request, res: Response): boolean {
  if (!req.auth) {
    reject(res, "UNAUTHORIZED", "Authentication is required.");
    return false;
  }

  if (req.auth.market !== req.context.market.market) {
    reject(
      res,
      "TOKEN_MARKET_MISMATCH",
      "Authenticated session does not match the active market.",
      403,
    );
    return false;
  }

  return true;
}

export function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = readBearerToken(req);
  if (!token) {
    reject(res, "UNAUTHORIZED", "Missing Bearer token.");
    return;
  }

  const payload = verifySignedToken(token, req.context.env.JWT_ACCESS_SECRET);
  if (!payload || payload.tokenType !== "admin") {
    reject(res, "UNAUTHORIZED", "Invalid or expired admin token.");
    return;
  }

  req.auth = payload;

  if (!enforceMarketScope(req, res)) {
    return;
  }

  next();
}

export function requireKdsAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = readBearerToken(req);
  if (!token) {
    reject(res, "UNAUTHORIZED", "Missing Bearer token.");
    return;
  }

  const payload = verifySignedToken(token, req.context.env.JWT_ACCESS_SECRET);
  if (!payload || payload.tokenType !== "kds") {
    reject(res, "UNAUTHORIZED", "Invalid or expired KDS token.");
    return;
  }

  req.auth = payload;

  if (!enforceMarketScope(req, res)) {
    return;
  }

  next();
}

export function requireRole(...roles: StaffRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth?.role || !roles.includes(req.auth.role)) {
      reject(res, "FORBIDDEN", "Insufficient permissions.", 403);
      return;
    }

    next();
  };
}

export function assertBranchAccess(
  req: Request,
  branchId: string,
  res: Response,
): boolean {
  if (!req.auth) {
    reject(res, "UNAUTHORIZED", "Authentication is required.");
    return false;
  }

  if (req.auth.role === "country_super_admin") {
    return true;
  }

  if (req.auth.role === "branch_admin" && req.auth.branchId === branchId) {
    return true;
  }

  reject(res, "FORBIDDEN", "Branch scope violation.", 403);
  return false;
}
