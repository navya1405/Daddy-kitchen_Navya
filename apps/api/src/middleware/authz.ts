import { createApiError } from "@repo/shared";
import type { NextFunction, Request, Response } from "express";

import {
  readAuthorizationContext,
  type AuthorizationContext,
} from "../lib/authorization.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authorization: AuthorizationContext | null;
    }
  }
}

export async function attachAuthorizationContext(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    req.authorization = await readAuthorizationContext(req);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireSignedInUser(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.authorization) {
    res
      .status(401)
      .json(createApiError("UNAUTHENTICATED", "Sign in required."));
    return;
  }

  next();
}

export function requireAdminAccess(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.authorization) {
    res
      .status(401)
      .json(createApiError("UNAUTHENTICATED", "Sign in required."));
    return;
  }

  if (!req.authorization.hasAdminAccess) {
    res
      .status(403)
      .json(
        createApiError(
          "FORBIDDEN",
          "Active super_admin or outlet_admin membership required.",
        ),
      );
    return;
  }

  next();
}

export function requireSuperAdminAccess(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  if (!req.authorization) {
    res
      .status(401)
      .json(createApiError("UNAUTHENTICATED", "Sign in required."));
    return;
  }

  if (!req.authorization.hasSuperAdminAccess) {
    res
      .status(403)
      .json(
        createApiError("FORBIDDEN", "Active super_admin membership required."),
      );
    return;
  }

  next();
}
